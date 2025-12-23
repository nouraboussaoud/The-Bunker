const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

// Public routes
router.get('/leaderboard', userController.getLeaderboard);
router.get('/:id', userController.getUserById);

// Admin routes
router.get('/', protect, authorize('ADMIN'), userController.getAllUsers);
router.put('/:id/role', protect, authorize('ADMIN'), userController.updateUserRole);
router.delete('/:id', protect, authorize('ADMIN'), userController.deactivateUser);

module.exports = router;
