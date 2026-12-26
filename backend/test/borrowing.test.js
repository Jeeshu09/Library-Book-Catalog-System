const { test, before, after } = require("node:test");
const assert = require("node:assert");
const mongoose = require("mongoose");

process.env.JWT_SECRET = "test_secret";
const app = require("../src/app");
const User = require("../src/models/User");
const Book = require("../src/models/Book");
const BorrowRecord = require("../src/models/BorrowRecord");
const Waitlist = require("../src/models/Waitlist");

let server, base;

before(async () => {
  await mongoose.connect(process.env.TEST_MONGO_URI || "mongodb://127.0.0.1:27017/library_test");
  await mongoose.connection.dropDatabase();
  await Promise.all([User, Book, BorrowRecord, Waitlist].map((m) => m.syncIndexes()));
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  server.close();
  await mongoose.disconnect();
});

const call = async (method, path, token, body) => {
  const res = await fetch(base + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body)
  });
  return { status: res.status, body: await res.json() };
};

const newUser = async (name) => {
  const email = `${name}@test.com`;
  await call("POST", "/auth/register", null, { name, email, password: "secret123", role: "admin" });
  return (await call("POST", "/auth/login", null, { email, password: "secret123" })).body;
};

const newBook = (copies) =>
  Book.create({ title: "Test", author: "A", category: "C", totalCopies: copies, availableCopies: copies });

const count = (results, status) => results.filter((r) => r.status === status).length;

test("signup cannot create an admin, and admin routes are protected", async () => {
  const { token, user } = await newUser("mallory");
  assert.strictEqual(user.role, "user");
  assert.strictEqual(user.password, undefined);
  assert.strictEqual((await call("GET", "/admin/users", token)).status, 403);
  assert.strictEqual((await call("POST", "/books", token, {})).status, 403);
});

test("20 users cannot take more copies than exist", async () => {
  const book = await newBook(3);
  const users = await Promise.all([...Array(20)].map((_, i) => newUser(`rush${i}`)));
  const results = await Promise.all(users.map((u) => call("POST", `/books/${book._id}/borrow`, u.token)));
  assert.strictEqual(count(results, 201), 3);
  assert.strictEqual((await Book.findById(book._id)).availableCopies, 0);
  assert.strictEqual(await BorrowRecord.countDocuments({ bookId: book._id }), 3);
});

test("repeated clicks create one loan, and repeated returns add one copy", async () => {
  const book = await newBook(5);
  const { token } = await newUser("clicker");
  const borrows = await Promise.all([...Array(10)].map(() => call("POST", `/books/${book._id}/borrow`, token)));
  assert.strictEqual(count(borrows, 201), 1);
  const returns = await Promise.all([...Array(10)].map(() => call("POST", `/borrow/return/${book._id}`, token)));
  assert.strictEqual(count(returns, 200), 1);
  assert.strictEqual((await Book.findById(book._id)).availableCopies, 5);
});

test("a returned copy goes to the waitlist in order", async () => {
  const book = await newBook(1);
  const [a, b, c] = await Promise.all(["ann", "bob", "cat"].map(newUser));
  await call("POST", `/books/${book._id}/borrow`, a.token);
  assert.strictEqual((await call("POST", `/books/${book._id}/waitlist`, b.token)).body.position, 1);
  assert.strictEqual((await call("POST", `/books/${book._id}/waitlist`, c.token)).body.position, 2);

  await call("POST", `/borrow/return/${book._id}`, a.token);
  assert.ok(await BorrowRecord.exists({ userId: b.user._id, bookId: book._id, status: "borrowed" }));
  assert.strictEqual((await Book.findById(book._id)).availableCopies, 0);
  assert.strictEqual((await call("GET", "/borrow/waitlist", c.token)).body.waitlist[0].position, 1);
});
