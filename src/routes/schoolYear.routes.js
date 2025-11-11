const express = require('express');
const router = express.Router();
const schoolYearController = require('../controllers/schoolYearController');
const { authenticate } = require('../middleware/auth');
const { authorize, isAdmin } = require('../middleware/authorize');
const { ROLES } = require('../config/constants');

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/school-years/active
 * @desc    Get active school year
 * @access  All authenticated users
 */
router.get('/active', schoolYearController.getActiveSchoolYear);

/**
 * @route   GET /api/school-years/stats
 * @desc    Get school year statistics
 * @access  Admin
 */
router.get('/stats', isAdmin, schoolYearController.getSchoolYearStats);

/**
 * @route   GET /api/school-years
 * @desc    Get all school years
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  schoolYearController.getAllSchoolYears
);

/**
 * @route   GET /api/school-years/:schoolYear
 * @desc    Get school year by ID
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/:schoolYear',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  schoolYearController.getSchoolYearById
);

/**
 * @route   POST /api/school-years
 * @desc    Create new school year
 * @access  Admin
 */
router.post('/', isAdmin, schoolYearController.createSchoolYear);

/**
 * @route   PUT /api/school-years/:schoolYear
 * @desc    Update school year
 * @access  Admin
 */
router.put('/:schoolYear', isAdmin, schoolYearController.updateSchoolYear);

/**
 * @route   DELETE /api/school-years/:schoolYear
 * @desc    Delete school year
 * @access  Admin
 */
router.delete('/:schoolYear', isAdmin, schoolYearController.deleteSchoolYear);

/**
 * @route   PATCH /api/school-years/:schoolYear/set-active
 * @desc    Set active school year
 * @access  Admin
 */
router.patch('/:schoolYear/set-active', isAdmin, schoolYearController.setActiveSchoolYear);

module.exports = router;