const express = require('express');
const router = express.Router();
const matchController = require('../controllers/match.controller');
const { protect, authorize } = require('../middleware/auth.middleware');
const { scoreUpdateLimiter } = require('../middleware/rateLimiter.middleware');

// Public routes
router.get('/', matchController.getAllMatches);
router.get('/:id', matchController.getMatch);

// Admin routes with rate limiting
router.patch('/:id/result', protect, authorize('ADMIN'), scoreUpdateLimiter, matchController.updateMatchScore);
// New simplified score update route
router.put('/:id/score', protect, authorize('ADMIN'), scoreUpdateLimiter, matchController.updateScore);

module.exports = router;
