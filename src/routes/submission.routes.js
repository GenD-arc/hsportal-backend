const express = require('express');
const router = express.Router();
const submissionController = require('../controllers/submissionController');
const { authenticate } = require('../middleware/auth');
const { authorize, isAdmin } = require('../middleware/authorize');
const { ROLES } = require('../config/constants');

// All routes require authentication
router.use(authenticate);

/**
 * Teacher/Adviser routes (own submissions)
 */

/**
 * @route   GET /api/submissions/my-submissions
 * @desc    Get current teacher's submissions
 * @access  Teacher, Adviser
 */
router.get(
  '/my-submissions',
  authorize([ROLES.TEACHER, ROLES.ADVISER, ROLES.ADMIN]),
  submissionController.getMySubmissions
);

/**
 * @route   GET /api/submissions/check-edit
 * @desc    Check if can edit grades
 * @access  Teacher, Adviser
 */
router.get(
  '/check-edit',
  authorize([ROLES.TEACHER, ROLES.ADVISER, ROLES.ADMIN]),
  submissionController.checkCanEdit
);

/**
 * @route   POST /api/submissions
 * @desc    Submit grades (create submission)
 * @access  Teacher, Adviser
 */
router.post(
  '/',
  authorize([ROLES.TEACHER, ROLES.ADVISER, ROLES.ADMIN]),
  submissionController.createSubmission
);

/**
 * Admin routes
 */

/**
 * @route   GET /api/submissions/stats
 * @desc    Get submission statistics
 * @access  Admin
 */
router.get('/stats', isAdmin, submissionController.getSubmissionStats);

/**
 * @route   GET /api/submissions/pending
 * @desc    Get pending submissions
 * @access  Admin
 */
router.get('/pending', isAdmin, submissionController.getPendingSubmissions);

/**
 * @route   GET /api/submissions/teacher/:teacherId/summary
 * @desc    Get teacher's submission summary
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/teacher/:teacherId/summary',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  submissionController.getTeacherSummary
);

/**
 * @route   GET /api/submissions/teacher/:teacherId
 * @desc    Get submissions by teacher
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/teacher/:teacherId',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  submissionController.getSubmissionsByTeacher
);

/**
 * @route   GET /api/submissions
 * @desc    Get all submissions
 * @access  Admin, Adviser
 */
router.get(
  '/',
  authorize([ROLES.ADMIN, ROLES.ADVISER]),
  submissionController.getAllSubmissions
);

/**
 * @route   GET /api/submissions/:submissionId
 * @desc    Get submission by ID
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/:submissionId',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  submissionController.getSubmissionById
);

/**
 * @route   PATCH /api/submissions/:submissionId/lock
 * @desc    Lock submission
 * @access  Admin
 */
router.patch('/:submissionId/lock', isAdmin, submissionController.lockSubmission);

/**
 * @route   PATCH /api/submissions/:submissionId/unlock
 * @desc    Unlock submission
 * @access  Admin
 */
router.patch('/:submissionId/unlock', isAdmin, submissionController.unlockSubmission);

/**
 * @route   DELETE /api/submissions/:submissionId
 * @desc    Delete submission
 * @access  Admin
 */
router.delete('/:submissionId', isAdmin, submissionController.deleteSubmission);

module.exports = router;