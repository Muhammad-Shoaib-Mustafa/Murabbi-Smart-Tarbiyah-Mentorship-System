
const express = require('express');
const router = express.Router();

const {
  markAttendance,
  getAllParticipations,
  getMyParticipation,
  approveVolunteerHours,
  updateAchievement,
  issueCertificate,
  getParticipationById
} = require('../controllers/participationControllers');

const { protect, authorize } = require('../middleware/authMiddleware');

// All participation routes require authentication
router.use(protect);

// Student: view their own participation history and volunteer hours
router.get(
  '/my-participation',
  getMyParticipation
);

// Admin: view all participation records
router.get(
  '/',
  authorize('admin'),
  getAllParticipations
);

// Admin: mark attendance
router.post(
  '/attendance',
  authorize('admin'),
  markAttendance
);

// Admin: approve volunteer hours
router.patch(
  '/:id/approve-hours',
  authorize('admin'),
  approveVolunteerHours
);

// Admin: update leadership achievements
router.patch(
  '/:id/achievement',
  authorize('admin'),
  updateAchievement
);

// Admin: issue a certificate
router.post(
  '/:id/certificate',
  authorize('admin'),
  issueCertificate
);

// Admin: view a specific participation record
router.get(
  '/:id',
  authorize('admin'),
  getParticipationById
);

module.exports = router;
