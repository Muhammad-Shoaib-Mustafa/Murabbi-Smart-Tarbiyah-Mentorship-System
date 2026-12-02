
const express = require("express");
const router = express.Router();

const {
  protect,
  authorize
} = require("../middleware/authMiddleware");

const {
  bookSession,
  getMySessions,
  getSessionById,
  rescheduleSession,
  confirmSession,
  completeSession,
  cancelSession,
  addMentorNotes,
  addMenteeFeedback
} = require("../controllers/sessionController");

// All session routes require authentication
router.use(protect);

// Mentee: book a session
router.post(
  "/",
  authorize("mentee"),
  bookSession
);

// Mentor and mentee: view their own sessions
router.get(
  "/my",
  authorize("mentor", "mentee", "admin"),
  getMySessions
);

// Mentee: reschedule own session
router.patch(
  "/:id/reschedule",
  authorize("mentee"),
  rescheduleSession
);

// Mentor: confirm a session
router.patch(
  "/:id/confirm",
  authorize("mentor"),
  confirmSession
);

// Mentor: mark a session completed
router.patch(
  "/:id/complete",
  authorize("mentor"),
  completeSession
);

// Mentor and mentee: cancel their own session
router.patch(
  "/:id/cancel",
  authorize("mentor", "mentee"),
  cancelSession
);

// Mentor: add session notes
router.patch(
  "/:id/notes",
  authorize("mentor"),
  addMentorNotes
);

// Mentee: submit feedback and rating
router.patch(
  "/:id/feedback",
  authorize("mentee"),
  addMenteeFeedback
);

// Mentor and mentee: view one session
router.get(
  "/:id",
  authorize("mentor", "mentee"),
  getSessionById
);

module.exports = router;
