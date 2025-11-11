const express = require('express');
const router = express.Router();
const yearLevelController = require('../controllers/yearLevelController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');
const { ROLES } = require('../config/constants');

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/year-levels/jhs
 * @desc    Get JHS year levels
 * @access  All authenticated users
 */
router.get('/jhs', yearLevelController.getJHSYearLevels);

/**
 * @route   GET /api/year-levels/shs
 * @desc    Get SHS year levels
 * @access  All authenticated users
 */
router.get('/shs', yearLevelController.getSHSYearLevels);

/**
 * @route   GET /api/year-levels/grading-system/:gradingSystem
 * @desc    Get year levels by grading system
 * @access  All authenticated users
 */
router.get('/grading-system/:gradingSystem', yearLevelController.getYearLevelsByGradingSystem);

/**
 * @route   GET /api/year-levels/:yearlevel/stats
 * @desc    Get year level with statistics
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/:yearlevel/stats',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  yearLevelController.getYearLevelWithStats
);

/**
 * @route   GET /api/year-levels
 * @desc    Get all year levels
 * @access  All authenticated users
 */
router.get('/', yearLevelController.getAllYearLevels);

/**
 * @route   GET /api/year-levels/:yearlevel
 * @desc    Get year level by ID
 * @access  All authenticated users
 */
router.get('/:yearlevel', yearLevelController.getYearLevelById);

module.exports = router;