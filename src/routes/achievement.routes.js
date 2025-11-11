const express = require('express');
const router = express.Router();
const achievementController = require('../controllers/achievementController');
const { authenticate } = require('../middleware/auth');
const { authorize, isAdmin, isStudent } = require('../middleware/authorize');
const { ROLES } = require('../config/constants');

// All routes require authentication
router.use(authenticate);

/**
 * Student routes (own achievements)
 */

/**
 * @route   GET /api/achievements/my-achievements
 * @desc    Get current student's achievements
 * @access  Student
 */
router.get('/my-achievements', isStudent, achievementController.getMyAchievements);

/**
 * Public/Shared routes
 */

/**
 * @route   GET /api/achievements/honor-roll
 * @desc    Get honor roll
 * @access  All authenticated users
 */
router.get('/honor-roll', achievementController.getHonorRoll);

/**
 * @route   GET /api/achievements/top-students
 * @desc    Get top students
 * @access  All authenticated users
 */
router.get('/top-students', achievementController.getTopStudents);

/**
 * Admin routes
 */

/**
 * @route   GET /api/achievements/statistics
 * @desc    Get achievement statistics
 * @access  Admin, Adviser
 */
router.get(
  '/statistics',
  authorize([ROLES.ADMIN, ROLES.ADVISER]),
  achievementController.getAchievementStatistics
);

/**
 * @route   POST /api/achievements/calculate
 * @desc    Calculate single student achievement
 * @access  Admin, Adviser, Teacher
 */
router.post(
  '/calculate',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  achievementController.calculateAchievement
);

/**
 * @route   POST /api/achievements/calculate-bulk
 * @desc    Bulk calculate achievements for all students
 * @access  Admin
 */
router.post('/calculate-bulk', isAdmin, achievementController.bulkCalculateAchievements);

/**
 * @route   GET /api/achievements/student/:userId/history
 * @desc    Get student's achievement history
 * @access  Admin, Adviser, Teacher, Student (own only)
 */
router.get(
  '/student/:userId/history',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER, ROLES.STUDENT]),
  achievementController.getStudentHistory
);

/**
 * @route   GET /api/achievements/student/:userId/qualifies
 * @desc    Check if student qualifies for honors
 * @access  Admin, Adviser, Teacher, Student (own only)
 */
router.get(
  '/student/:userId/qualifies',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER, ROLES.STUDENT]),
  achievementController.checkQualifiesForHonors
);

/**
 * @route   GET /api/achievements/student/:userId
 * @desc    Get achievements by student
 * @access  Admin, Adviser, Teacher, Student (own only)
 */
router.get(
  '/student/:userId',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER, ROLES.STUDENT]),
  achievementController.getAchievementsByStudent
);

/**
 * @route   GET /api/achievements
 * @desc    Get all achievements
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  achievementController.getAllAchievements
);

/**
 * @route   GET /api/achievements/:achievementId
 * @desc    Get achievement by ID
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/:achievementId',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  achievementController.getAchievementById
);

/**
 * @route   DELETE /api/achievements/:achievementId
 * @desc    Delete achievement
 * @access  Admin
 */
router.delete('/:achievementId', isAdmin, achievementController.deleteAchievement);

module.exports = router;