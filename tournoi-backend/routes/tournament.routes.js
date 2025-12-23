const express = require('express');
const router = express.Router();
const tournamentController = require('../controllers/tournament.controller');
const { generateGroups } = require('../controllers/group.controller');
const { protect, authorize } = require('../middleware/auth.middleware');
const { groupGenerationLimiter, finalPhaseLimiter, adminActionLimiter } = require('../middleware/rateLimiter.middleware');

// Public routes
router.get('/', tournamentController.getAllTournaments);
router.get('/:id', tournamentController.getTournament);
router.get('/:id/leaderboard', tournamentController.getTournamentLeaderboard);
router.get('/:id/champion', tournamentController.getTournamentChampion);
router.get('/:id/bracket-matches', tournamentController.getBracketMatches);

// Protected routes (User)
router.post('/:id/register', protect, tournamentController.registerForTournament);
router.delete('/:id/register', protect, tournamentController.unregisterFromTournament);

// Protected routes (Admin) with rate limiting
router.post('/', protect, authorize('ADMIN'), adminActionLimiter, tournamentController.createTournament);
router.put('/:id', protect, authorize('ADMIN'), adminActionLimiter, tournamentController.updateTournament);
router.delete('/:id', protect, authorize('ADMIN'), adminActionLimiter, tournamentController.deleteTournament);
router.post('/:id/reset', protect, authorize('ADMIN'), adminActionLimiter, tournamentController.resetTournament);

// Group and bracket generation (Admin) with stricter rate limiting
router.post('/:id/groups/generate', protect, authorize('ADMIN'), groupGenerationLimiter, generateGroups);
router.post('/:id/final-phase/generate', protect, authorize('ADMIN'), finalPhaseLimiter, tournamentController.generateFinalPhase);
router.post('/:id/advance-round', protect, authorize('ADMIN'), adminActionLimiter, tournamentController.advanceTournamentRound);

module.exports = router;
