const express = require("express");
const router = express.Router();

const { protect, authorize } = require("../middleware/authMiddleware");
const {
  getSignals,
  acknowledgeSignal,
  escalateSignal,
  reportConcern,
  getMyConcerns,
  getSentimentSummary,
} = require("../controllers/riskController");

router.use(protect);

// Students report concerns and follow their status.
router.post("/concerns", authorize("mentee"), reportConcern);
router.get("/concerns/my", authorize("mentee"), getMyConcerns);

// Mentors and admins review alerts.
router.get("/summary", authorize("mentor", "admin"), getSentimentSummary);
router.get("/", authorize("mentor", "admin"), getSignals);
router.patch("/:id/acknowledge", authorize("mentor", "admin"), acknowledgeSignal);
router.patch("/:id/escalate", authorize("mentor"), escalateSignal);

module.exports = router;
