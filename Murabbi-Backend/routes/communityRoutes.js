const express = require('express');
const router = express.Router();

const {
  createCommunityProgram,
  getAllCommunityPrograms,
  getCommunityProgramById,
  updateCommunityProgram,
  deleteCommunityProgram
} = require('../controllers/communityControllers');

const {
  protect,
  authorize
} = require('../middleware/authMiddleware');

// All community program routes require login
router.use(protect);

// Get all visible community programs
router.get('/', getAllCommunityPrograms);

// Get one community program by ID
router.get('/:id', getCommunityProgramById);

// Admin-only routes
router.post(
  '/',
  authorize('admin', 'coordinator'),
  createCommunityProgram
);

router.put(
  '/:id',
  authorize('admin', 'coordinator'),
  updateCommunityProgram
);

router.delete(
  '/:id',
  authorize('admin', 'coordinator'),
  deleteCommunityProgram
);

module.exports = router;