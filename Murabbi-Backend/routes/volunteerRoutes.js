
const express = require('express');
const router = express.Router();

const {
  registerForEvent,
  getAllRegistrations,
  getMyRegistrations,
  approveRegistration,
  rejectRegistration,
  cancelMyRegistration
} = require('../controllers/volunteerControllers');

const { protect, authorize } = require('../middleware/authMiddleware');

// All volunteer routes require authentication
router.use(protect);

// Student: register for an event
router.post(
  '/register',
  authorize('mentee'),
  registerForEvent
);

// Student: view their own registrations
router.get(
  '/my-registrations',
  authorize('mentee'),
  getMyRegistrations
);

// Student: cancel their own registration
router.patch(
  '/:id/cancel',
  authorize('mentee'),
  cancelMyRegistration
);

// Admin: view all registrations
router.get(
  '/',
  authorize('admin', 'coordinator'),
  getAllRegistrations
);

// Admin: approve a registration
router.patch(
  '/:id/approve',
  authorize('admin', 'coordinator'),
  approveRegistration
);

// Admin: reject a registration
router.patch(
  '/:id/reject',
  authorize('admin', 'coordinator'),
  rejectRegistration
);

module.exports = router;
