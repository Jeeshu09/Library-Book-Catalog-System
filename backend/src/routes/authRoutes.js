const express = require("express");
const { rateLimit } = require("express-rate-limit");
const { createHash } = require("node:crypto");

const router = express.Router();

const { registerUser, loginUser } =
  require("../controllers/authController");

const options = {
  windowMs: 15 * 60 * 1000,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    message: "Too many attempts. Please try again later."
  }
};

const sharedLimiter = rateLimit({
  ...options,
  limit: 300,
  keyGenerator: () => "auth-service"
});

const accountLimiter = () => rateLimit({
  ...options,
  limit: 10,
  keyGenerator: (req) => {
    const email = typeof req.body?.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";

    return createHash("sha256")
      .update(email)
      .digest("hex");
  }
});

router.post("/register", sharedLimiter, accountLimiter(), registerUser);
router.post("/login", sharedLimiter, accountLimiter(), loginUser);

module.exports = router;
