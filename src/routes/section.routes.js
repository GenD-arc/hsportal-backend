const express = require('express');
const router = express.Router();
const sectionController = require('../controllers/sectionController');
const { authenticate } = require('../middleware/auth');
const { authorize, isAdmin, isAdviser } = require('../middleware/authorize');
const { ROLES } = require('../config/constants');

// All routes require authentication
router.use(authenticate);

/**
 * Adviser routes (own sections)
 */

/**
 * @route   GET /api/sections/my-sections
 * @desc    Get adviser's own sections
 * @access  Adviser
 */
router.get('/my-sections', isAdviser, sectionController.getMySections);

/**
 * Admin and Teacher routes
 */

/**
 * @route   GET /api/sections/stats
 * @desc    Get section statistics
 * @access  Admin
 */
router.get('/stats', isAdmin, sectionController.getSectionStats);

/**
 * @route   GET /api/sections/without-adviser
 * @desc    Get sections without adviser
 * @access  Admin
 */
router.get('/without-adviser', isAdmin, sectionController.getSectionsWithoutAdviser);

/**
 * @route   GET /api/sections/year-level/:yearLevel
 * @desc    Get sections by year level
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/year-level/:yearLevel',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  sectionController.getSectionsByYearLevel
);

/**
 * @route   GET /api/sections/school-year/:schoolYear
 * @desc    Get sections by school year
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/school-year/:schoolYear',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  sectionController.getSectionsBySchoolYear
);

/**
 * @route   GET /api/sections/adviser/:adviserId
 * @desc    Get sections by adviser
 * @access  Admin
 */
router.get('/adviser/:adviserId', isAdmin, sectionController.getSectionsByAdviser);

/**
 * @route   GET /api/sections/:sectionId/students
 * @desc    Get section with students
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/:sectionId/students',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  sectionController.getSectionWithStudents
);

/**
 * @route   GET /api/sections
 * @desc    Get all sections
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  sectionController.getAllSections
);

/**
 * @route   GET /api/sections/:sectionId
 * @desc    Get section by ID
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/:sectionId',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  sectionController.getSectionById
);

/**
 * @route   POST /api/sections
 * @desc    Create new section
 * @access  Admin
 */
router.post('/', isAdmin, sectionController.createSection);

/**
 * @route   PUT /api/sections/:sectionId
 * @desc    Update section
 * @access  Admin
 */
router.put('/:sectionId', isAdmin, sectionController.updateSection);

/**
 * @route   DELETE /api/sections/:sectionId
 * @desc    Delete section
 * @access  Admin
 */
router.delete('/:sectionId', isAdmin, sectionController.deleteSection);

/**
 * @route   PATCH /api/sections/:sectionId/assign-adviser
 * @desc    Assign adviser to section
 * @access  Admin
 */
router.patch('/:sectionId/assign-adviser', isAdmin, sectionController.assignAdviser);

/**
 * @route   PATCH /api/sections/:sectionId/remove-adviser
 * @desc    Remove adviser from section
 * @access  Admin
 */
router.patch('/:sectionId/remove-adviser', isAdmin, sectionController.removeAdviser);

module.exports = router;