const BorrowRecord = require("../models/BorrowRecord");
const Waitlist = require("../models/Waitlist");
const withBookLock = require("../utils/bookLock");
const Book = require("../models/Book");

// 🔹 GET ALL BOOKS (NO LIMIT - FIXED)
const getAllBooks = async (req, res) => {
  try {
    const { search = "", category, available } = req.query;

    const query = {};

    // 🔍 Search filter
    if (search) {
      // treat the search text as plain text, not as a pattern
      const text = String(search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      query.$or = [
        { title: { $regex: text, $options: "i" } },
        { author: { $regex: text, $options: "i" } },
        { category: { $regex: text, $options: "i" } }
      ];
    }

    // 📂 Category filter
    if (category) {
      query.category = { $regex: `^${category}$`, $options: "i" };
    }

    // 📌 Available copies filter (NEW)
    if (available === "true") {
      query.availableCopies = { $gt: 0 };
    }

    // ✅ IMPORTANT FIX → NO LIMIT
    const books = await Book.find(query).sort({ createdAt: -1 });

    return res.status(200).json(books);

  } catch (error) {
    return res.status(500).json({ message: "Server error fetching books" });
  }
};

// 🔹 GET BOOK BY ID
const getBookById = async (req, res) => {
  try {
    const { id } = req.params;
    const book = await Book.findById(id);

    if (!book) {
      return res.status(404).json({ message: "Book not found" });
    }

    return res.status(200).json(book);
  } catch (error) {
    return res.status(400).json({ message: "Invalid book id" });
  }
};

// 🔹 CREATE BOOK (ADMIN)
const createBook = async (req, res) => {
  try {
    const { title, author, category, description, totalCopies } = req.body;

    if (!title || !author || !category) {
      return res.status(400).json({ message: "title, author, and category are required" });
    }

    const book = await Book.create({
      title,
      author,
      category,
      description,
      totalCopies: Number(totalCopies) || 1,
      availableCopies: Number(totalCopies) || 1
    });

    return res.status(201).json({
      message: "Book created successfully",
      book
    });
  } catch (error) {
    return res.status(500).json({ message: "Server error creating book" });
  }
};

// 🔹 UPDATE BOOK (ADMIN)
const updateBook = async (req, res) => {
  const id = req.params.id.toLowerCase();

  if (!/^[a-f0-9]{24}$/.test(id)) {
    return res.status(400).json({ message: "Invalid book id" });
  }

  const allowed = ["title", "author", "category", "description"];
  const body = req.body || {};
  const fields = Object.keys(body);

  if (!fields.length || fields.some(key =>
    !allowed.includes(key) ||
    typeof body[key] !== "string" ||
    (key !== "description" && !body[key].trim())
  )) {
    return res.status(400).json({ message: "Invalid book details" });
  }

  try {
    return await withBookLock(id, async () => {
      const book = await Book.findById(id);

      if (!book) {
        return res.status(404).json({ message: "Book not found" });
      }

      for (const key of fields) {
        book[key] = body[key].trim();
      }

      await book.save();

      return res.json({
        message: "Book updated successfully",
        book
      });
    });
  } catch (error) {
    return res.status(500).json({ message: "Unable to update book" });
  }
};

const deleteBook = async (req, res) => {
  const id = req.params.id.toLowerCase();

  if (!/^[a-f0-9]{24}$/.test(id)) {
    return res.status(400).json({ message: "Invalid book id" });
  }

  try {
    return await withBookLock(id, async () => {
      const book = await Book.findById(id);

      if (!book) {
        return res.status(404).json({ message: "Book not found" });
      }

      const history = await BorrowRecord.exists({ bookId: id });
      const waiting = await Waitlist.exists({ bookId: id });

      if (history || waiting) {
        return res.status(409).json({
          message: "Cannot delete a book with loan history or waitlist"
        });
      }

      await book.deleteOne();

      return res.json({ message: "Book deleted successfully" });
    });
  } catch (error) {
    return res.status(500).json({ message: "Unable to delete book" });
  }
};

module.exports = {
  getAllBooks,
  getBookById,
  createBook,
  updateBook,
  deleteBook
};