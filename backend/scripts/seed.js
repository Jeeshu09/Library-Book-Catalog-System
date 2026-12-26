require("dotenv").config();
const mongoose = require("mongoose");
const Book = require("../src/models/Book");

const books = [
  ["Clean Code", "Robert C. Martin", "Programming", 2],
  ["Introduction to Algorithms", "Cormen et al.", "Algorithms", 1],
  ["Operating System Concepts", "Silberschatz et al.", "Systems", 3]
];

(async () => {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  for (const [title, author, category, copies] of books) {
    await Book.updateOne(
      { title },
      { $setOnInsert: { title, author, category, totalCopies: copies, availableCopies: copies, availabilityStatus: "available" } },
      { upsert: true }
    );
  }
  console.log("Sample books added");
  await mongoose.disconnect();
})().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
