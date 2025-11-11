const ReattemptRequest = require('../models/ReattemptRequest');
const { successResponse } = require('../utils/responseHandler');
const { BadRequestError, NotFoundError } = require('../utils/errorTypes');
const { ROLES } = require('../config/constants');

/**
 * Get all requests
 * GET /api/reattempts
 */
exports.getAllRequests = async (req, res, next) => {
  try {
    const { teacher_id, section_id, school_year, period_id, status } = req.query;

    const filters = {};
    if (teacher_id) filters.teacher_id = teacher_id;
    if (section_id) filters.section_id = section_id;
    if (school_year) filters.school_year = school_year;
    if (period_id) filters.period_id = period_id;
    if (status) filters.status = status;

    const requests = await ReattemptRequest.findAll(filters);

    return successResponse(res, 'Reattempt requests retrieved successfully', requests, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get request by ID
 * GET /api/reattempts/:requestId
 */
exports.getRequestById = async (req, res, next) => {
  try {
    const { requestId } = req.params;

    const request = await ReattemptRequest.findById(requestId);

    if (!request) {
      throw new NotFoundError('Request not found');
    }

    return successResponse(res, 'Request retrieved successfully', request, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get requests by teacher
 * GET /api/reattempts/teacher/:teacherId
 */
exports.getRequestsByTeacher = async (req, res, next) => {
  try {
    const { teacherId } = req.params;
    const { school_year, status } = req.query;

    const filters = {};
    if (school_year) filters.school_year = school_year;
    if (status) filters.status = status;

    const requests = await ReattemptRequest.findByTeacher(teacherId, filters);

    return successResponse(res, 'Teacher requests retrieved successfully', requests, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get pending requests
 * GET /api/reattempts/pending
 */
exports.getPendingRequests = async (req, res, next) => {
  try {
    const { school_year } = req.query;

    const filters = {};
    if (school_year) filters.school_year = school_year;

    const requests = await ReattemptRequest.getPending(filters);

    return successResponse(res, 'Pending requests retrieved successfully', requests, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Create new request
 * POST /api/reattempts
 */
exports.createRequest = async (req, res, next) => {
  try {
    const {
      sub_code,
      subject_name,
      section_id,
      section_name,
      school_year,
      period_id,
      grading_period,
      reason,
    } = req.body;
    const teacher_id = req.user.userId;

    // Validate required fields
    if (
      !sub_code ||
      !subject_name ||
      !section_id ||
      !section_name ||
      !school_year ||
      !period_id ||
      !grading_period ||
      !reason
    ) {
      throw new BadRequestError('All fields are required');
    }

    if (reason.trim().length < 10) {
      throw new BadRequestError('Reason must be at least 10 characters long');
    }

    const request = await ReattemptRequest.create({
      sub_code,
      subject_name,
      section_id,
      section_name,
      teacher_id,
      school_year,
      period_id,
      grading_period,
      reason,
    });

    return successResponse(res, 'Reattempt request submitted successfully', request, 201);
  } catch (error) {
    next(error);
  }
};

/**
 * Approve request
 * PATCH /api/reattempts/:requestId/approve
 */
exports.approveRequest = async (req, res, next) => {
  try {
    const { requestId } = req.params;
    const { expiration_hours } = req.body;
    const approvedBy = req.user.userId;

    const expirationHours = expiration_hours || 24; // Default 24 hours

    if (expirationHours < 1 || expirationHours > 168) {
      throw new BadRequestError('Expiration hours must be between 1 and 168 (7 days)');
    }

    const request = await ReattemptRequest.approve(requestId, approvedBy, expirationHours);

    return successResponse(
      res,
      `Request approved. Teacher can edit grades for ${expirationHours} hours.`,
      request,
      200
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Reject request
 * PATCH /api/reattempts/:requestId/reject
 */
exports.rejectRequest = async (req, res, next) => {
  try {
    const { requestId } = req.params;
    const approvedBy = req.user.userId;

    const request = await ReattemptRequest.reject(requestId, approvedBy);

    return successResponse(res, 'Request rejected successfully', request, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Complete request
 * PATCH /api/reattempts/:requestId/complete
 */
exports.completeRequest = async (req, res, next) => {
  try {
    const { requestId } = req.params;

    const request = await ReattemptRequest.complete(requestId);

    return successResponse(
      res,
      'Request completed. Grades are now locked again.',
      request,
      200
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Cancel request (by teacher)
 * DELETE /api/reattempts/:requestId/cancel
 */
exports.cancelRequest = async (req, res, next) => {
  try {
    const { requestId } = req.params;
    const teacherId = req.user.userId;

    await ReattemptRequest.cancel(requestId, teacherId);

    return successResponse(res, 'Request cancelled successfully', null, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Delete request (admin only)
 * DELETE /api/reattempts/:requestId
 */
exports.deleteRequest = async (req, res, next) => {
  try {
    const { requestId } = req.params;

    await ReattemptRequest.delete(requestId);

    return successResponse(res, 'Request deleted successfully', null, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Check and lock expired requests
 * POST /api/reattempts/check-expired
 */
exports.checkExpiredRequests = async (req, res, next) => {
  try {
    const expiredCount = await ReattemptRequest.checkExpired();

    return successResponse(
      res,
      `${expiredCount} expired requests locked successfully`,
      { expired_count: expiredCount },
      200
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Get request statistics
 * GET /api/reattempts/statistics
 */
exports.getRequestStatistics = async (req, res, next) => {
  try {
    const { school_year, period_id } = req.query;

    const filters = {};
    if (school_year) filters.school_year = school_year;
    if (period_id) filters.period_id = period_id;

    const statistics = await ReattemptRequest.getStatistics(filters);

    return successResponse(res, 'Request statistics retrieved successfully', statistics, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get my requests (for logged-in teacher)
 * GET /api/reattempts/my-requests
 */
exports.getMyRequests = async (req, res, next) => {
  try {
    const { userId, role } = req.user;

    // Check if user is teacher or adviser
    if (role !== ROLES.TEACHER && role !== ROLES.ADVISER && role !== ROLES.ADMIN) {
      throw new BadRequestError('This endpoint is only for teachers and advisers');
    }

    const { school_year, status } = req.query;

    const filters = {};
    if (school_year) filters.school_year = school_year;
    if (status) filters.status = status;

    const requests = await ReattemptRequest.findByTeacher(userId, filters);

    return successResponse(res, 'Your requests retrieved successfully', requests, 200);
  } catch (error) {
    next(error);
  }
};