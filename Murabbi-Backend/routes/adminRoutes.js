
const express = require("express");
const router = express.Router();

// ========================================
// AUTHENTICATION MIDDLEWARE
// ========================================

const {
  protect,
  authorize
} = require("../middleware/authMiddleware");

// ========================================
// ADMIN CONTROLLERS
// ========================================
const {
  getDashboardStats,
  getAdminProfile,

  // Student Management
  getAllStudents,
  getStudentById,
  updateStudentStatus,
  deleteStudent,
  updateStudentMentor,

  // Mentor Management
  getAllMentors,
  getMentorById,
  updateMentorStatus,

  // Admin-created accounts
  createAdminUser

} = require("../controllers/adminController");

const {
  listUsers,
  updateUser,
  deleteUser
} = require("../controllers/adminUserController");


// ========================================
// ADMIN DASHBOARD
// ========================================

router.get(
  "/dashboard",
  protect,
  authorize("admin"),
  getDashboardStats
);


// ========================================
// ADMIN PROFILE
// ========================================

router.get(
  "/profile",
  protect,
  authorize("admin"),
  getAdminProfile
);


// ========================================
// MANAGE STUDENTS
// ========================================

// ========================================
// MANAGE STUDENTS
// ========================================

// Create Student / Mentor account with email verification
router.post(
  "/users",
  protect,
  authorize("admin"),
  createAdminUser
);

// List, edit and delete any account (students, mentors, admins)
router.get(
  "/users",
  protect,
  authorize("admin"),
  listUsers
);

router.patch(
  "/users/:id",
  protect,
  authorize("admin"),
  updateUser
);

router.delete(
  "/users/:id",
  protect,
  authorize("admin"),
  deleteUser
);

// Get all students + Search + Pagination
router.get(
  "/students",
  protect,
  authorize("admin"),
  getAllStudents
);

// Activate / Deactivate student
router.patch(
  "/students/:id/status",
  protect,
  authorize("admin"),
  updateStudentStatus
);

// Assign / Change / Remove student mentor
router.patch(
  "/students/:id/mentor",
  protect,
  authorize("admin"),
  updateStudentMentor
);

// Delete student
router.delete(
  "/students/:id",
  protect,
  authorize("admin"),
  deleteStudent
);


// ========================================
// MANAGE MENTORS
// ========================================

// Get all mentors + Search + Pagination
router.get(
  "/mentors",
  protect,
  authorize("admin"),
  getAllMentors
);

// Get individual mentor details
router.get(
  "/mentors/:id",
  protect,
  authorize("admin"),
  getMentorById
);

// Activate / Deactivate mentor
router.patch(
  "/mentors/:id/status",
  protect,
  authorize("admin"),
  updateMentorStatus
);


// ========================================
// EXPORT ROUTER
// ========================================

module.exports = router;
