
const express = require('express');
const router = express.Router();

const {
  createRecordingRequest,
  submitRecordingConsent,
  approveCounselingRecording,
  startRecording,
  completeRecording,
  getMyRecordings,
  deleteRecording
} = require('../controllers/recordingControllers');

const { protect, authorize } = require('../middleware/authMiddleware');

// All recording routes require authentication
router.use(protect);

// Mentor / Mentee: request a session recording
router.post(
  '/request',
  authorize('mentor', 'mentee'),
  createRecordingRequest
);

// Mentor / Mentee: submit or withdraw recording consent
router.patch(
  '/:id/consent',
  authorize('mentor', 'mentee'),
  submitRecordingConsent
);

// Admin: approve counseling recording
router.patch(
  '/:id/approve-counseling',
  authorize('admin'),
  approveCounselingRecording
);

// Mentor / Mentee: start recording
router.patch(
  '/:id/start',
  authorize('mentor', 'mentee'),
  startRecording
);

// Mentor / Mentee: complete recording
router.patch(
  '/:id/complete',
  authorize('mentor', 'mentee'),
  completeRecording
);

// Mentor / Mentee: view their own recordings
router.get(
  '/my-recordings',
  authorize('mentor', 'mentee'),
  getMyRecordings
);

// Mentor / Mentee: delete their own recording
router.delete(
  '/:id',
  authorize('mentor', 'mentee'),
  deleteRecording
);

module.exports = router;
