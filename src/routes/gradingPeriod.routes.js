const express = require('express');
const router = express.Router();
const gradingPeriodController = require('../controllers/gradingPeriodController');
const { authenticate } = require('../middleware/auth');
const { authorize, isAdmin } = require('../middleware/authorize');
const { ROLES } = require('../config/constants');

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/grading-periods/stats
 * @desc    Get grading period statistics
 * @access  Admin
 */
router.get('/stats', isAdmin, gradingPeriodController.getGradingPeriodStats);

/**
 * @route   GET /api/grading-periods/open
 * @desc    Get open grading periods
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/open',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  gradingPeriodController.getOpenGradingPeriods
);

/**
 * @route   GET /api/grading-periods/current/:yearLevel/:schoolYear
 * @desc    Get current grading period
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/current/:yearLevel/:schoolYear',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  gradingPeriodController.getCurrentGradingPeriod
);

/**
 * @route   GET /api/grading-periods/school-year/:schoolYear/level/:yearLevel
 * @desc    Get grading periods by school year and level
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/school-year/:schoolYear/level/:yearLevel',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  gradingPeriodController.getGradingPeriodsBySchoolYearAndLevel
);

/**
 * @route   GET /api/grading-periods/:periodId/stats
 * @desc    Get grading period with statistics
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/:periodId/stats',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  gradingPeriodController.getGradingPeriodWithStats
);

/**
 * @route   GET /api/grading-periods/:periodId/check-input
 * @desc    Check if grade input is allowed
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/:periodId/check-input',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  gradingPeriodController.checkGradeInput
);

/**
 * @route   GET /api/grading-periods
 * @desc    Get all grading periods
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  gradingPeriodController.getAllGradingPeriods
);

/**
 * @route   GET /api/grading-periods/:periodId
 * @desc    Get grading period by ID
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/:periodId',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  gradingPeriodController.getGradingPeriodById
);

/**
 * @route   POST /api/grading-periods
 * @desc    Create new grading period
 * @access  Admin
 */
router.post('/', isAdmin, gradingPeriodController.createGradingPeriod);

/**
 * @route   PUT /api/grading-periods/:periodId
 * @desc    Update grading period
 * @access  Admin
 */
router.put('/:periodId', isAdmin, gradingPeriodController.updateGradingPeriod);

/**
 * @route   DELETE /api/grading-periods/:periodId
 * @desc    Delete grading period
 * @access  Admin
 */
router.delete('/:periodId', isAdmin, gradingPeriodController.deleteGradingPeriod);

/**
 * @route   PATCH /api/grading-periods/:periodId/open
 * @desc    Open grading period
 * @access  Admin
 */
router.patch('/:periodId/open', isAdmin, gradingPeriodController.openGradingPeriod);

/**
 * @route   PATCH /api/grading-periods/:periodId/close
 * @desc    Close grading period
 * @access  Admin
 */
router.patch('/:periodId/close', isAdmin, gradingPeriodController.closeGradingPeriod);

module.exports = router;