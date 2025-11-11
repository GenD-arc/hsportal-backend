const express = require('express');
const router = express.Router();
const subjectController = require('../controllers/subjectController');
const { authenticate } = require('../middleware/auth');
const { authorize, isAdmin } = require('../middleware/authorize');
const { ROLES } = require('../config/constants');

// All routes require authentication
router.use(authenticate);

/**
 * Teacher/Adviser routes (own subjects)
 */

/**
 * @route   GET /api/subjects/my-subjects
 * @desc    Get teacher's own subjects
 * @access  Teacher, Adviser
 */
router.get(
  '/my-subjects',
  authorize([ROLES.TEACHER, ROLES.ADVISER, ROLES.ADMIN]),
  subjectController.getMySubjects
);

/**
 * Admin routes
 */

/**
 * @route   GET /api/subjects/stats
 * @desc    Get subject statistics
 * @access  Admin
 */
router.get('/stats', isAdmin, subjectController.getSubjectStats);

/**
 * @route   GET /api/subjects/without-teacher
 * @desc    Get subjects without teacher
 * @access  Admin
 */
router.get('/without-teacher', isAdmin, subjectController.getSubjectsWithoutTeacher);

/**
 * @route   GET /api/subjects/year-level/:yearLevel
 * @desc    Get subjects by year level
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/year-level/:yearLevel',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  subjectController.getSubjectsByYearLevel
);

/**
 * @route   GET /api/subjects/school-year/:schoolYear
 * @desc    Get subjects by school year
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/school-year/:schoolYear',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  subjectController.getSubjectsBySchoolYear
);

/**
 * @route   GET /api/subjects/teacher/:teacherId
 * @desc    Get subjects by teacher
 * @access  Admin
 */
router.get('/teacher/:teacherId', isAdmin, subjectController.getSubjectsByTeacher);

/**
 * @route   GET /api/subjects/:subCode/:yearLevel/:schoolYear/assignments
 * @desc    Get subject with assignments
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/:subCode/:yearLevel/:schoolYear/assignments',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  subjectController.getSubjectWithAssignments
);

/**
 * @route   GET /api/subjects
 * @desc    Get all subjects
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  subjectController.getAllSubjects
);

/**
 * @route   GET /api/subjects/:subCode/:yearLevel/:schoolYear
 * @desc    Get subject by ID
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/:subCode/:yearLevel/:schoolYear',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  subjectController.getSubjectById
);

/**
 * @route   POST /api/subjects
 * @desc    Create new subject
 * @access  Admin
 */
router.post('/', isAdmin, subjectController.createSubject);

/**
 * @route   PUT /api/subjects/:subCode/:yearLevel/:schoolYear
 * @desc    Update subject
 * @access  Admin
 */
router.put('/:subCode/:yearLevel/:schoolYear', isAdmin, subjectController.updateSubject);

/**
 * @route   DELETE /api/subjects/:subCode/:yearLevel/:schoolYear
 * @desc    Delete subject
 * @access  Admin
 */
router.delete('/:subCode/:yearLevel/:schoolYear', isAdmin, subjectController.deleteSubject);

/**
 * @route   PATCH /api/subjects/:subCode/:yearLevel/:schoolYear/assign-teacher
 * @desc    Assign teacher to subject
 * @access  Admin
 */
router.patch(
  '/:subCode/:yearLevel/:schoolYear/assign-teacher',
  isAdmin,
  subjectController.assignTeacher
);

/**
 * @route   PATCH /api/subjects/:subCode/:yearLevel/:schoolYear/remove-teacher
 * @desc    Remove teacher from subject
 * @access  Admin
 */
router.patch(
  '/:subCode/:yearLevel/:schoolYear/remove-teacher',
  isAdmin,
  subjectController.removeTeacher
);

module.exports = router;