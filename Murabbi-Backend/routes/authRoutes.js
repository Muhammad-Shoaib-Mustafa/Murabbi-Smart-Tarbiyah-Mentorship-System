
const express = require("express");
const rateLimit = require("express-rate-limit");

const router = express.Router();

const {
  signup,
  login,
  getMe,
  updateMe,
  changePassword,
  deleteMe,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword
} = require("../controllers/authController");

const {
  protect
} = require("../middleware/authMiddleware");

const { listMentors } = require("../controllers/adminUserController");
const { loginLimiter, signupLimiter } = require("../middleware/security");

// ==========================================
// PASSWORD RESET RATE LIMITERS
// ==========================================

const forgotPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many password reset requests. Please try again after 15 minutes."
  }
});

const resetPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many reset attempts. Please try again after 15 minutes."
  }
});

// ==========================================
// AUTHENTICATION ROUTES
// ==========================================

// Student and Mentor Signup
router.post("/signup", signupLimiter, signup);

// Student, Mentor and Admin Login
router.post("/login", loginLimiter, login);

// Verify Email OTP
router.post("/verify-email", signupLimiter, verifyEmail);

// Resend Email Verification OTP
router.post("/resend-verification", signupLimiter, resendVerification);

// Request Password Reset OTP
router.post(
  "/forgot-password",
  forgotPasswordLimiter,
  forgotPassword
);

// Verify Reset OTP and Update Password
router.post(
  "/reset-password",
  resetPasswordLimiter,
  resetPassword
);

// Get Current Logged-in User
router.get("/me", protect, getMe);

// Update / delete the current user's own profile
router.patch("/me", protect, updateMe);
router.delete("/me", protect, deleteMe);
router.post("/change-password", protect, changePassword);

// Directory of active mentors for students browsing mentor profiles
router.get("/mentors", protect, listMentors);

module.exports = router;
