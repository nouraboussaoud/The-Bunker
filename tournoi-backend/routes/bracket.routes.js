const express = require('express');
const router = express.Router();
const {
  generateBracket,
  generateBracketFromGroups,
  updateBracketMatch,
  getBracket,
  getPendingMatches
} = require('../controllers/bracket.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

// Public route - Get bracket
router.get('/:id/bracket', getBracket);

// Admin routes - Generate and manage bracket
router.post('/:id/bracket/generate', protect, authorize('ADMIN'), generateBracket);
router.post('/:id/bracket/generate-from-groups', protect, authorize('ADMIN'), generateBracketFromGroups);
router.put('/:id/bracket/match/:matchId', protect, authorize('ADMIN'), updateBracketMatch);
router.get('/:id/pending-matches', protect, authorize('ADMIN'), getPendingMatches);

module.exports = router;
