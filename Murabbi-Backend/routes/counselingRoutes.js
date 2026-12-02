const express = require("express");
const router = express.Router();

const { protect, authorize } = require("../middleware/authMiddleware");
const {
  createRequest,
  getRequests,
  updateRequest,
} = require("../controllers/counselingController");

router.use(protect);

// Student: request a counseling conversation
router.post("/", authorize("mentee"), createRequest);

// Everyone: list the requests they are allowed to see
router.get("/", authorize("mentee", "mentor", "admin"), getRequests);

// Student cancels, mentor/admin responds
router.patch("/:id", authorize("mentee", "mentor", "admin"), updateRequest);

module.exports = router;
