
const express = require("express");
const router = express.Router();

const {
  protect,
  authorize
} = require("../middleware/authMiddleware");

const {
  getMentorDashboard,
  getAssignedMentees,
  getMenteeById
} = require("../controllers/mentorController");

// Mentor authorization
router.use(protect);
router.use(authorize("mentor"));

// Dashboard
router.get("/dashboard", getMentorDashboard);

// Assigned mentees
router.get("/mentees", getAssignedMentees);

// Individual mentee profile
router.get("/mentees/:id", getMenteeById);

module.exports = router;
