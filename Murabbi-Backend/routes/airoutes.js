const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();

const { chatWithAI } = require('../controllers/aicontroller');
const { optionalAuth } = require('../middleware/authMiddleware');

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

module.exports = router;
