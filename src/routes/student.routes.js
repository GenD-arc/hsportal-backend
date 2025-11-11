const express = require('express');
const router = express.Router();
const studentController = require('../controllers/studentController');
const { authenticate } = require('../middleware/auth');
const { authorize, isAdmin, isStudent } = require('../middleware/authorize');
const { ROLES } = require('../config/constants');

// All routes require authentication
router.use(authenticate);

/**
 * Student's own profile routes (no admin required)
 */

/**
 * @route   GET /api/students/me
 * @desc    Get current student's profile
 * @access  Student
 */
router.get('/me', isStudent, studentController.getMyProfile);

/**
 * @route   PUT /api/students/me
 * @desc    Update current student's profile
 * @access  Student
 */
router.put('/me', isStudent, studentController.updateMyProfile);

/**
 * Admin-only routes
 */

/**
 * @route   GET /api/students/stats
 * @desc    Get student statistics
 * @access  Admin
 */
router.get('/stats', isAdmin, studentController.getStudentStats);

/**
 * @route   GET /api/students/year-level/:yearLevel
 * @desc    Get students by year level
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/year-level/:yearLevel',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  studentController.getStudentsByYearLevel
);

/**
 * @route   GET /api/students/section/:sectionId
 * @desc    Get students by section
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/section/:sectionId',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  studentController.getStudentsBySection
);

/**
 * @route   GET /api/students/strand/:strand
 * @desc    Get students by strand
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/strand/:strand',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  studentController.getStudentsByStrand
);

/**
 * @route   GET /api/students
 * @desc    Get all students
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  studentController.getAllStudents
);

/**
 * @route   GET /api/students/:userId
 * @desc    Get student by ID
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/:userId',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  studentController.getStudentById
);

/**
 * @route   POST /api/students
 * @desc    Create new student
 * @access  Admin
 */
router.post('/', isAdmin, studentController.createStudent);

/**
 * @route   PUT /api/students/:userId
 * @desc    Update student
 * @access  Admin
 */
router.put('/:userId', isAdmin, studentController.updateStudent);

/**
 * @route   DELETE /api/students/:userId
 * @desc    Delete student
 * @access  Admin
 */
router.delete('/:userId', isAdmin, studentController.deleteStudent);

/**
 * @route   PATCH /api/students/:userId/assign-section
 * @desc    Assign student to section
 * @access  Admin
 */
router.patch('/:userId/assign-section', isAdmin, studentController.assignToSection);

/**
 * @route   PATCH /api/students/:userId/remove-section
 * @desc    Remove student from section
 * @access  Admin
 */
router.patch('/:userId/remove-section', isAdmin, studentController.removeFromSection);

/**
 * @route   PATCH /api/students/:userId/enrollment-status
 * @desc    Update student enrollment status
 * @access  Admin
 */
router.patch('/:userId/enrollment-status', isAdmin, studentController.updateEnrollmentStatus);

module.exports = router;