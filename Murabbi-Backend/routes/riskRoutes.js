const express = require("express");
const router = express.Router();

const { protect, authorize } = require("../middleware/authMiddleware");
const { getSignals, acknowledgeSignal } = require("../controllers/riskController");

router.use(protect);

router.get("/", authorize("mentor", "admin"), getSignals);
router.patch("/:id/acknowledge", authorize("mentor", "admin"), acknowledgeSignal);

module.exports = router;
