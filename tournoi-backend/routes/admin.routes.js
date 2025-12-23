const express = require('express');
const router = express.Router();
const adminController = require('../controllers/match.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

// Admin only routes
router.post('/tournaments/:id/draw-groups', protect, authorize('ADMIN'), adminController.drawGroups);
router.get('/groups/:id/standings', adminController.getGroupStandings);

module.exports = router;
