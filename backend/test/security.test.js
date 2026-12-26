const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");

process.env.NODE_ENV = "production";
process.env.CORS_ORIGINS = "";

const app = require("../src/app");

let server, base;

before(async () => {
  await new Promise(resolve => {
    server = app.listen(0, "127.0.0.1", resolve);
  });
  base = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  await new Promise(resolve => server.close(resolve));
});

test("security headers are enabled", async () => {
  const res = await fetch(base + "/health");
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("x-content-type-options"), "nosniff");
  assert.equal(res.headers.get("x-powered-by"), null);
});

test("production frontend is allowed", async () => {
  const origin = "https://library-book-catalog-system.vercel.app";
  const res = await fetch(base + "/health", {
    headers: { Origin: origin }
  });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("access-control-allow-origin"), origin);
});

test("unknown origins are rejected", async () => {
  const res = await fetch(base + "/health", {
    headers: { Origin: "https://unknown.example" }
  });
  assert.equal(res.status, 403);
  assert.equal(res.headers.get("access-control-allow-origin"), null);
});

test("login attempts are rate limited", async () => {
  for (let i = 0; i < 11; i++) {
    const res = await fetch(base + "/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "rate-limit@example.com"
      })
    });

    assert.equal(res.status, i < 10 ? 400 : 429);

    if (i === 10) {
      assert.ok(res.headers.get("retry-after"));
    }
  }
});

test("registration attempts are rate limited", async () => {
  for (let i = 0; i < 11; i++) {
    const res = await fetch(base + "/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "register-limit@example.com"
      })
    });

    assert.equal(res.status, i < 10 ? 400 : 429);
  }
});
