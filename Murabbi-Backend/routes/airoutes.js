const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();

const { chatWithAI, getHistory, setHistorySaved, clearHistory } = require('../controllers/aicontroller');
const { optionalAuth, protect } = require('../middleware/authMiddleware');

// Protect the AI provider quota from abuse.
const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many messages. Please wait a minute and try again.'
  }
});

// Signed-in students get risk detection linked to their account; the
// public landing page chat keeps working without a token.
router.post('/chat', chatLimiter, optionalAuth, chatWithAI);

// Encrypted chat history for signed-in users. Messages are deleted
// automatically after the retention period unless the user keeps them.
router.get('/history', protect, getHistory);
router.patch('/history/save', protect, setHistorySaved);
router.delete('/history', protect, clearHistory);

module.exports = router;
