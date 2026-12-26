const mongoose = require("mongoose");

const waitlistSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    bookId: { type: mongoose.Schema.Types.ObjectId, ref: "Book", required: true }
  },
  { timestamps: true, versionKey: false }
);

// A user can be in a book's queue only once
waitlistSchema.index({ userId: 1, bookId: 1 }, { unique: true });
waitlistSchema.index({ bookId: 1, createdAt: 1 });

module.exports = mongoose.model("Waitlist", waitlistSchema);
