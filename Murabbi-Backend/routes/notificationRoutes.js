
const express = require('express');

const {
  protect,
  authorize
} = require('../middleware/authMiddleware');

const controller = require('../controllers/notificationController');

const router = express.Router();

// Public endpoint: browser push public key
router.get(
  '/vapid-public-key',
  controller.getVapidPublicKey
);

// Authentication required for all remaining routes
router.use(protect);

// User notifications
router.get('/', controller.getNotifications);

// Mark notifications as read
router.patch('/read-all', controller.markAllAsRead);
router.patch('/:id/read', controller.markAsRead);

// Browser push subscription
router.post(
  '/push-subscriptions',
  controller.savePushSubscription
);

// Notification preferences
router.get('/preferences', controller.getPreferences);

router.post(
  '/preferences',
  controller.updatePreferences
);

// Admin-only announcement
router.post(
  '/broadcast',
  authorize('admin'),
  controller.broadcastNotification
);

// Mentor-only message to assigned student
// Mentor-only message to assigned student
router.post(
  '/mentor-message',
  authorize('mentor'),
  controller.sendMentorMessage
);

// Admin-only Gmail SMTP test
router.post(
  '/test-email',
  authorize('admin'),
  controller.sendTestEmail
);

// Export router
module.exports = router;