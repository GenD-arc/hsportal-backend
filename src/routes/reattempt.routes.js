const express = require('express');
const router = express.Router();
const reattemptController = require('../controllers/reattemptController');
const { authenticate } = require('../middleware/auth');
const { authorize, isAdmin } = require('../middleware/authorize');
const { ROLES } = require('../config/constants');

// All routes require authentication
router.use(authenticate);

/**
 * Teacher/Adviser routes (own requests)
 */

/**
 * @route   GET /api/reattempts/my-requests
 * @desc    Get current teacher's requests
 * @access  Teacher, Adviser
 */
router.get(
  '/my-requests',
  authorize([ROLES.TEACHER, ROLES.ADVISER, ROLES.ADMIN]),
  reattemptController.getMyRequests
);

/**
 * @route   POST /api/reattempts
 * @desc    Create new reattempt request
 * @access  Teacher, Adviser
 */
router.post(
  '/',
  authorize([ROLES.TEACHER, ROLES.ADVISER, ROLES.ADMIN]),
  reattemptController.createRequest
);

/**
 * @route   DELETE /api/reattempts/:requestId/cancel
 * @desc    Cancel request (by teacher)
 * @access  Teacher, Adviser
 */
router.delete(
  '/:requestId/cancel',
  authorize([ROLES.TEACHER, ROLES.ADVISER, ROLES.ADMIN]),
  reattemptController.cancelRequest
);

/**
 * @route   PATCH /api/reattempts/:requestId/complete
 * @desc    Complete request (finish editing)
 * @access  Teacher, Adviser
 */
router.patch(
  '/:requestId/complete',
  authorize([ROLES.TEACHER, ROLES.ADVISER, ROLES.ADMIN]),
  reattemptController.completeRequest
);

/**
 * Admin routes
 */

/**
 * @route   GET /api/reattempts/statistics
 * @desc    Get request statistics
 * @access  Admin
 */
router.get('/statistics', isAdmin, reattemptController.getRequestStatistics);

/**
 * @route   GET /api/reattempts/pending
 * @desc    Get pending requests
 * @access  Admin
 */
router.get('/pending', isAdmin, reattemptController.getPendingRequests);

/**
 * @route   POST /api/reattempts/check-expired
 * @desc    Check and lock expired requests
 * @access  Admin
 */
router.post('/check-expired', isAdmin, reattemptController.checkExpiredRequests);

/**
 * @route   PATCH /api/reattempts/:requestId/approve
 * @desc    Approve request
 * @access  Admin
 */
router.patch('/:requestId/approve', isAdmin, reattemptController.approveRequest);

/**
 * @route   PATCH /api/reattempts/:requestId/reject
 * @desc    Reject request
 * @access  Admin
 */
router.patch('/:requestId/reject', isAdmin, reattemptController.rejectRequest);

/**
 * @route   GET /api/reattempts/teacher/:teacherId
 * @desc    Get requests by teacher
 * @access  Admin, Adviser
 */
router.get(
  '/teacher/:teacherId',
  authorize([ROLES.ADMIN, ROLES.ADVISER]),
  reattemptController.getRequestsByTeacher
);

/**
 * @route   GET /api/reattempts
 * @desc    Get all requests
 * @access  Admin, Adviser
 */
router.get(
  '/',
  authorize([ROLES.ADMIN, ROLES.ADVISER]),
  reattemptController.getAllRequests
);

/**
 * @route   GET /api/reattempts/:requestId
 * @desc    Get request by ID
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/:requestId',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  reattemptController.getRequestById
);

/**
 * @route   DELETE /api/reattempts/:requestId
 * @desc    Delete request (admin only)
 * @access  Admin
 */
router.delete('/:requestId', isAdmin, reattemptController.deleteRequest);

module.exports = router;