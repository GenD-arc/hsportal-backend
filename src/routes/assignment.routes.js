const express = require('express');
const router = express.Router();
const assignmentController = require('../controllers/assignmentController');
const { authenticate } = require('../middleware/auth');
const { authorize, isAdmin } = require('../middleware/authorize');
const { ROLES } = require('../config/constants');

// All routes require authentication
router.use(authenticate);

/**
 * Teacher/Adviser routes (own assignments)
 */

/**
 * @route   GET /api/assignments/my-assignments
 * @desc    Get teacher's own assignments
 * @access  Teacher, Adviser
 */
router.get(
  '/my-assignments',
  authorize([ROLES.TEACHER, ROLES.ADVISER, ROLES.ADMIN]),
  assignmentController.getMyAssignments
);

/**
 * Admin routes
 */

/**
 * @route   GET /api/assignments/stats
 * @desc    Get assignment statistics
 * @access  Admin
 */
router.get('/stats', isAdmin, assignmentController.getAssignmentStats);

/**
 * @route   POST /api/assignments/bulk
 * @desc    Bulk create assignments
 * @access  Admin
 */
router.post('/bulk', isAdmin, assignmentController.bulkCreateAssignments);

/**
 * @route   GET /api/assignments/teacher/:teacherId/workload
 * @desc    Get teacher workload
 * @access  Admin
 */
router.get('/teacher/:teacherId/workload', isAdmin, assignmentController.getTeacherWorkload);

/**
 * @route   GET /api/assignments/teacher/:teacherId
 * @desc    Get assignments by teacher
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/teacher/:teacherId',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  assignmentController.getAssignmentsByTeacher
);

/**
 * @route   GET /api/assignments/section/:sectionId/schedule
 * @desc    Get section schedule
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/section/:sectionId/schedule',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  assignmentController.getSectionSchedule
);

/**
 * @route   GET /api/assignments/section/:sectionId
 * @desc    Get assignments by section
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/section/:sectionId',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  assignmentController.getAssignmentsBySection
);

/**
 * @route   GET /api/assignments/subject/:subCode/:yearLevel/:schoolYear
 * @desc    Get assignments by subject
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/subject/:subCode/:yearLevel/:schoolYear',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  assignmentController.getAssignmentsBySubject
);

/**
 * @route   GET /api/assignments
 * @desc    Get all assignments
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  assignmentController.getAllAssignments
);

/**
 * @route   GET /api/assignments/:assignmentId
 * @desc    Get assignment by ID
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/:assignmentId',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  assignmentController.getAssignmentById
);

/**
 * @route   POST /api/assignments
 * @desc    Create new assignment
 * @access  Admin
 */
router.post('/', isAdmin, assignmentController.createAssignment);

/**
 * @route   PUT /api/assignments/:assignmentId
 * @desc    Update assignment (change teacher)
 * @access  Admin
 */
router.put('/:assignmentId', isAdmin, assignmentController.updateAssignment);

/**
 * @route   DELETE /api/assignments/:assignmentId
 * @desc    Delete assignment
 * @access  Admin
 */
router.delete('/:assignmentId', isAdmin, assignmentController.deleteAssignment);

module.exports = router;