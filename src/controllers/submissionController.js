const GradeSubmission = require('../models/GradeSubmission');
const { successResponse } = require('../utils/responseHandler');
const { BadRequestError, NotFoundError, ForbiddenError } = require('../utils/errorTypes');
const { ROLES } = require('../config/constants');

/**
 * Get all submissions
 * GET /api/submissions
 */
exports.getAllSubmissions = async (req, res, next) => {
  try {
    const { sub_code, section_id, teacher_id, school_year, period_id, can_edit } = req.query;

    const filters = {};
    if (sub_code) filters.sub_code = sub_code;
    if (section_id) filters.section_id = section_id;
    if (teacher_id) filters.teacher_id = teacher_id;
    if (school_year) filters.school_year = school_year;
    if (period_id) filters.period_id = period_id;
    if (can_edit !== undefined) filters.can_edit = can_edit === 'true' || can_edit === '1' ? 1 : 0;

    const submissions = await GradeSubmission.findAll(filters);

    return successResponse(res, 'Submissions retrieved successfully', submissions, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get submission by ID
 * GET /api/submissions/:submissionId
 */
exports.getSubmissionById = async (req, res, next) => {
  try {
    const { submissionId } = req.params;

    const submission = await GradeSubmission.findById(submissionId);

    if (!submission) {
      throw new NotFoundError('Submission not found');
    }

    return successResponse(res, 'Submission retrieved successfully', submission, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get submissions by teacher
 * GET /api/submissions/teacher/:teacherId
 */
exports.getSubmissionsByTeacher = async (req, res, next) => {
  try {
    const { teacherId } = req.params;
    const { school_year, period_id } = req.query;

    const filters = {};
    if (school_year) filters.school_year = school_year;
    if (period_id) filters.period_id = period_id;

    const submissions = await GradeSubmission.findByTeacher(teacherId, filters);

    return successResponse(res, 'Teacher submissions retrieved successfully', submissions, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Create submission (submit grades)
 * POST /api/submissions
 */
exports.createSubmission = async (req, res, next) => {
  try {
    const { sub_code, section_id, school_year, period_id } = req.body;
    const teacher_id = req.user.userId;

    // Validate required fields
    if (!sub_code || !section_id || !school_year || !period_id) {
      throw new BadRequestError('All fields are required');
    }

    const submission = await GradeSubmission.create({
      sub_code,
      section_id,
      teacher_id,
      school_year,
      period_id,
    });

    return successResponse(
      res,
      'Grades submitted successfully. Grades are now locked.',
      submission,
      201
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Lock submission
 * PATCH /api/submissions/:submissionId/lock
 */
exports.lockSubmission = async (req, res, next) => {
  try {
    const { submissionId } = req.params;

    const submission = await GradeSubmission.lock(submissionId);

    return successResponse(res, 'Submission locked successfully', submission, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Unlock submission
 * PATCH /api/submissions/:submissionId/unlock
 */
exports.unlockSubmission = async (req, res, next) => {
  try {
    const { submissionId } = req.params;

    const submission = await GradeSubmission.unlock(submissionId);

    return successResponse(res, 'Submission unlocked successfully', submission, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Delete submission
 * DELETE /api/submissions/:submissionId
 */
exports.deleteSubmission = async (req, res, next) => {
  try {
    const { submissionId } = req.params;

    await GradeSubmission.delete(submissionId);

    return successResponse(res, 'Submission deleted successfully', null, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Check if can edit grades
 * GET /api/submissions/check-edit
 */
exports.checkCanEdit = async (req, res, next) => {
  try {
    const { sub_code, section_id, school_year, period_id } = req.query;
    const teacher_id = req.user.userId;

    if (!sub_code || !section_id || !school_year || !period_id) {
      throw new BadRequestError('All parameters are required');
    }

    const result = await GradeSubmission.canEdit(
      sub_code,
      section_id,
      teacher_id,
      school_year,
      period_id
    );

    return successResponse(res, 'Edit permission checked successfully', result, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get submission statistics
 * GET /api/submissions/stats
 */
exports.getSubmissionStats = async (req, res, next) => {
  try {
    const { school_year, period_id } = req.query;

    const filters = {};
    if (school_year) filters.school_year = school_year;
    if (period_id) filters.period_id = period_id;

    const stats = await GradeSubmission.getStatistics(filters);

    return successResponse(res, 'Submission statistics retrieved successfully', stats, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get teacher's submission summary
 * GET /api/submissions/teacher/:teacherId/summary
 */
exports.getTeacherSummary = async (req, res, next) => {
  try {
    const { teacherId } = req.params;
    const { school_year, period_id } = req.query;

    if (!school_year || !period_id) {
      throw new BadRequestError('School year and period ID are required');
    }

    const summary = await GradeSubmission.getTeacherSummary(teacherId, school_year, period_id);

    return successResponse(res, 'Teacher submission summary retrieved successfully', summary, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get pending submissions (not yet submitted)
 * GET /api/submissions/pending
 */
exports.getPendingSubmissions = async (req, res, next) => {
  try {
    const { school_year, period_id } = req.query;

    if (!school_year || !period_id) {
      throw new BadRequestError('School year and period ID are required');
    }

    const pending = await GradeSubmission.getPendingSubmissions(school_year, period_id);

    return successResponse(res, 'Pending submissions retrieved successfully', pending, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get my submissions (for logged-in teacher)
 * GET /api/submissions/my-submissions
 */
exports.getMySubmissions = async (req, res, next) => {
  try {
    const { userId, role } = req.user;

    // Check if user is teacher or adviser
    if (role !== ROLES.TEACHER && role !== ROLES.ADVISER && role !== ROLES.ADMIN) {
      throw new BadRequestError('This endpoint is only for teachers and advisers');
    }

    const { school_year, period_id } = req.query;

    const filters = {};
    if (school_year) filters.school_year = school_year;
    if (period_id) filters.period_id = period_id;

    const submissions = await GradeSubmission.findByTeacher(userId, filters);

    return successResponse(res, 'Your submissions retrieved successfully', submissions, 200);
  } catch (error) {
    next(error);
  }
};