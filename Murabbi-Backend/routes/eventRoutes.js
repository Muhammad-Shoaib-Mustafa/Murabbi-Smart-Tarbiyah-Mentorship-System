const express = require('express');
const router = express.Router();

const {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  cancelEvent,
  archiveEvent
} = require('../controllers/eventControllers');

const { protect, authorize } = require('../middleware/authMiddleware');

// All event routes require authentication
router.use(protect);

// Get all events
router.get('/', getAllEvents);

// Get a single event by ID
router.get('/:id', getEventById);

// Create a new event (Admin only)
router.post(
  '/',
  authorize('admin'),
  createEvent
);

// Update event details (Admin only)
router.put(
  '/:id',
  authorize('admin'),
  updateEvent
);

// Cancel an event (Admin only)
router.patch(
  '/:id/cancel',
  authorize('admin'),
  cancelEvent
);

// Archive an event (Admin only)
router.patch(
  '/:id/archive',
  authorize('admin'),
  archiveEvent
);

module.exports = router;