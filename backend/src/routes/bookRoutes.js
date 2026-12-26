const express = require("express");
const router = express.Router();

const { getAllBooks, getBookById, createBook, updateBook, deleteBook } = require("../controllers/bookController");
const { borrowBook, joinWaitlist, leaveWaitlist } = require("../controllers/borrowController");
const { authMiddleware, adminOnly } = require("../middlewares/authMiddleware");

// startup safety checks
if (typeof getAllBooks !== "function") throw new TypeError("getAllBooks must be a function");
if (typeof getBookById !== "function") throw new TypeError("getBookById must be a function");
if (typeof borrowBook !== "function") throw new TypeError("borrowBook must be a function");
if (typeof authMiddleware !== "function") throw new TypeError("authMiddleware must be a function");

router.get("/", getAllBooks);
router.post("/", authMiddleware, adminOnly, createBook);
router.get("/:id", getBookById);
router.patch("/:id", authMiddleware, adminOnly, updateBook);
router.delete("/:id", authMiddleware, adminOnly, deleteBook);

router.post("/:bookId/borrow", authMiddleware, borrowBook);
router.post("/:bookId/waitlist", authMiddleware, joinWaitlist);
router.delete("/:bookId/waitlist", authMiddleware, leaveWaitlist);

module.exports = router;