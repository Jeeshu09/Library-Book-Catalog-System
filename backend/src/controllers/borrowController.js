const mongoose = require("mongoose");
const BorrowRecord = require("../models/BorrowRecord");
const Book = require("../models/Book");
const Waitlist = require("../models/Waitlist");
const withBookLock = require("../utils/bookLock");

const LOAN_DAYS = 7;
const fail = (res, code, message) => res.status(code).json({ message });

const createLoan = (userId, bookId) => {
  const borrowDate = new Date();
  const dueDate = new Date(borrowDate);
  dueDate.setDate(dueDate.getDate() + LOAN_DAYS);
  return BorrowRecord.create({ userId, bookId, borrowDate, dueDate });
};

// Checks the id, locks the book, and turns unexpected errors into a 500
const forBook = (handler) => async (req, res) => {
  const { bookId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(bookId)) return fail(res, 400, "Invalid bookId");
  try {
    await withBookLock(bookId, () => handler(req, res, bookId));
  } catch (error) {
    console.error("[borrow]", error);
    fail(res, 500, "Server error");
  }
};

const borrowBook = forBook(async (req, res, bookId) => {
  if (!(await Book.exists({ _id: bookId }))) return fail(res, 404, "Book not found");

  // The unique index rejects a second active loan for the same user and book
  let record;
  try {
    record = await createLoan(req.user._id, bookId);
  } catch (error) {
    if (error.code === 11000) return fail(res, 400, "You have already borrowed this book");
    throw error;
  }

  // Take a copy only if one is left; if not, undo the loan
  let book;
  try {
    book = await Book.findOneAndUpdate(
      { _id: bookId, availableCopies: { $gt: 0 } },
      { $inc: { availableCopies: -1 } },
      { returnDocument: "after" }
    );
    if (book && book.availableCopies === 0) {
      await Book.updateOne({ _id: bookId }, { availabilityStatus: "unavailable" });
      book.availabilityStatus = "unavailable";
    }
  } catch (error) {
    await record.deleteOne();
    throw error;
  }
  if (!book) {
    await record.deleteOne();
    return fail(res, 400, "Book is not available for borrowing");
  }

  await Waitlist.deleteOne({ userId: req.user._id, bookId });
  return res.status(201).json({ message: "Book borrowed successfully", record, book });
});

// Lends a returned copy to the person who has waited longest
const lendToNextInLine = async (bookId) => {
  let next;
  while ((next = await Waitlist.findOne({ bookId }).sort({ createdAt: 1, _id: 1 }))) {
    try {
      await createLoan(next.userId, bookId);
      await next.deleteOne();
      return true;
    } catch (error) {
      if (error.code !== 11000) throw error;
      await next.deleteOne(); // they already have it
    }
  }
  return false;
};

const returnBook = forBook(async (req, res, bookId) => {
  // Changing the status in one step means a loan cannot be returned twice
  const record = await BorrowRecord.findOneAndUpdate(
    { userId: req.user._id, bookId, status: "borrowed" },
    { status: "returned", returnDate: new Date() }
  );
  if (!record) return fail(res, 404, "No active borrow record found");

  if (!(await lendToNextInLine(bookId))) {
    await Book.updateOne(
      { _id: bookId, $expr: { $lt: ["$availableCopies", "$totalCopies"] } },
      { $inc: { availableCopies: 1 }, availabilityStatus: "available" }
    );
  }
  return res.status(200).json({ message: "Book returned successfully" });
});

const joinWaitlist = forBook(async (req, res, bookId) => {
  const book = await Book.findById(bookId);
  if (!book) return fail(res, 404, "Book not found");
  if (book.availableCopies > 0) return fail(res, 400, "A copy is available, so borrow it now");
  if (await BorrowRecord.exists({ userId: req.user._id, bookId, status: "borrowed" })) {
    return fail(res, 400, "You have already borrowed this book");
  }
  try {
    await Waitlist.create({ userId: req.user._id, bookId });
  } catch (error) {
    if (error.code === 11000) return fail(res, 400, "You are already on the waitlist");
    throw error;
  }
  const position = await Waitlist.countDocuments({ bookId });
  return res.status(201).json({ message: `Joined the waitlist at position ${position}`, position });
});

const leaveWaitlist = forBook(async (req, res, bookId) => {
  await Waitlist.deleteOne({ userId: req.user._id, bookId });
  return res.status(200).json({ message: "Left the waitlist" });
});

const getMyWaitlist = async (req, res) => {
  try {
    const entries = await Waitlist.find({ userId: req.user._id })
      .populate("bookId", "title author")
      .sort({ createdAt: 1 });
    const waitlist = await Promise.all(
      entries.map(async (entry) => ({
        bookId: entry.bookId?._id,
        title: entry.bookId?.title,
        position:
          1 +
          (await Waitlist.countDocuments({
            bookId: entry.bookId?._id,
            createdAt: { $lt: entry.createdAt }
          }))
      }))
    );
    return res.status(200).json({ waitlist });
  } catch (error) {
    console.error("[waitlist]", error);
    return fail(res, 500, "Server error fetching waitlist");
  }
};

const getMyBorrowedBooks = async (req, res) => {
  try {
    const records = await BorrowRecord.find({ userId: req.user._id })
      .populate("bookId", "title author category availableCopies totalCopies availabilityStatus")
      .sort({ createdAt: -1 });
    return res.status(200).json({ records });
  } catch (error) {
    console.error("[getMyBorrowedBooks]", error);
    return fail(res, 500, "Server error fetching borrowed books");
  }
};

module.exports = { borrowBook, returnBook, joinWaitlist, leaveWaitlist, getMyWaitlist, getMyBorrowedBooks };
