const mongoose = require("mongoose");

const bookSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  author: { type: String, required: true, trim: true },
  category: { type: String, required: true, trim: true },
  description: { type: String, trim: true },
  availableCopies: { type: Number, default: 1, min: 0 },
  totalCopies: { type: Number, default: 1, min: 1 },
  availabilityStatus: {
    type: String,
    enum: ["available", "unavailable"],
    default: "available"
  }
}, { timestamps: true });

// No next() needed
bookSchema.pre("validate", function () {
  if (this.availableCopies > this.totalCopies) {
    this.availableCopies = this.totalCopies;
  }
  this.availabilityStatus = this.availableCopies > 0 ? "available" : "unavailable";
});

module.exports = mongoose.model("Book", bookSchema);