const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authenticate } = require('../middleware/auth');
const { isAdmin } = require('../middleware/authorize');

// All routes require authentication and admin role
router.use(authenticate);
router.use(isAdmin);

/**
 * @route   GET /api/users/stats
 * @desc    Get user statistics
 * @access  Admin
 */
router.get('/stats', userController.getUserStats);

/**
 * @route   POST /api/users/check-email
 * @desc    Check if email exists
 * @access  Admin
 */
router.post('/check-email', userController.checkEmail);

/**
 * @route   GET /api/users
 * @desc    Get all users
 * @access  Admin
 */
router.get('/', userController.getAllUsers);

/**
 * @route   GET /api/users/:userId
 * @desc    Get user by ID
 * @access  Admin
 */
router.get('/:userId', userController.getUserById);

/**
 * @route   POST /api/users
 * @desc    Create new user
 * @access  Admin
 */
router.post('/', userController.createUser);

/**
 * @route   PUT /api/users/:userId
 * @desc    Update user
 * @access  Admin
 */
router.put('/:userId', userController.updateUser);

/**
 * @route   DELETE /api/users/:userId
 * @desc    Delete user
 * @access  Admin
 */
router.delete('/:userId', userController.deleteUser);

/**
 * @route   PATCH /api/users/:userId/activate
 * @desc    Activate user account
 * @access  Admin
 */
router.patch('/:userId/activate', userController.activateUser);

/**
 * @route   PATCH /api/users/:userId/deactivate
 * @desc    Deactivate user account
 * @access  Admin
 */
router.patch('/:userId/deactivate', userController.deactivateUser);

module.exports = router;