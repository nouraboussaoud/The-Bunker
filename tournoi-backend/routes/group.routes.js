const express = require('express');
const router = express.Router();
const { 
  generateGroupMatches,
  getGroupLeaderboard,
  getGroupWinner,
  getGroupById,
  createManualMatch,
  checkAndAdvanceRound
} = require('../controllers/group.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

// Public/User routes - Get group leaderboard
router.get('/:id/leaderboard', getGroupLeaderboard);

// Public/User routes - Get group winner
router.get('/:id/winner', getGroupWinner);

// Protected User routes - Get group by ID (accessible to logged in users)
router.get('/:id', protect, getGroupById);

// Admin only routes
router.post('/:id/matches/create', protect, authorize('ADMIN'), createManualMatch);
router.post('/:id/matches/generate', protect, authorize('ADMIN'), generateGroupMatches);
router.post('/:id/check-round', protect, authorize('ADMIN'), checkAndAdvanceRound);

module.exports = router;
