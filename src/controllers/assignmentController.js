const Assignment = require('../models/Assignment');
const { successResponse } = require('../utils/responseHandler');
const { BadRequestError, NotFoundError } = require('../utils/errorTypes');
const { ROLES } = require('../config/constants');

/**
 * Get all assignments
 * GET /api/assignments
 */
exports.getAllAssignments = async (req, res, next) => {
  try {
    const { sub_code, teacher_id, section_id, yearlevel, school_year } = req.query;

    const filters = {};
    if (sub_code) filters.sub_code = sub_code;
    if (teacher_id) filters.teacher_id = teacher_id;
    if (section_id) filters.section_id = section_id;
    if (yearlevel) filters.yearlevel = yearlevel;
    if (school_year) filters.school_year = school_year;

    const assignments = await Assignment.findAll(filters);

    return successResponse(res, 'Assignments retrieved successfully', assignments, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get assignment by ID
 * GET /api/assignments/:assignmentId
 */
exports.getAssignmentById = async (req, res, next) => {
  try {
    const { assignmentId } = req.params;

    const assignment = await Assignment.findById(assignmentId);

    if (!assignment) {
      throw new NotFoundError('Assignment not found');
    }

    return successResponse(res, 'Assignment retrieved successfully', assignment, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get assignments by teacher
 * GET /api/assignments/teacher/:teacherId
 */
exports.getAssignmentsByTeacher = async (req, res, next) => {
  try {
    const { teacherId } = req.params;
    const { school_year } = req.query;

    const assignments = await Assignment.findByTeacher(teacherId, school_year);

    return successResponse(res, 'Teacher assignments retrieved successfully', assignments, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get assignments by section
 * GET /api/assignments/section/:sectionId
 */
exports.getAssignmentsBySection = async (req, res, next) => {
  try {
    const { sectionId } = req.params;

    const assignments = await Assignment.findBySection(sectionId);

    return successResponse(res, 'Section assignments retrieved successfully', assignments, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get section schedule (all subjects and teachers)
 * GET /api/assignments/section/:sectionId/schedule
 */
exports.getSectionSchedule = async (req, res, next) => {
  try {
    const { sectionId } = req.params;

    const schedule = await Assignment.getSectionSchedule(sectionId);

    return successResponse(res, 'Section schedule retrieved successfully', schedule, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get assignments by subject
 * GET /api/assignments/subject/:subCode/:yearLevel/:schoolYear
 */
exports.getAssignmentsBySubject = async (req, res, next) => {
  try {
    const { subCode, yearLevel, schoolYear } = req.params;

    const assignments = await Assignment.findBySubject(subCode, yearLevel, schoolYear);

    return successResponse(res, 'Subject assignments retrieved successfully', assignments, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get teacher workload
 * GET /api/assignments/teacher/:teacherId/workload
 */
exports.getTeacherWorkload = async (req, res, next) => {
  try {
    const { teacherId } = req.params;
    const { school_year } = req.query;

    const workload = await Assignment.getTeacherWorkload(teacherId, school_year);

    return successResponse(res, 'Teacher workload retrieved successfully', workload, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Create new assignment
 * POST /api/assignments
 */
exports.createAssignment = async (req, res, next) => {
  try {
    const { sub_code, teacher_id, section_id, yearlevel, school_year } = req.body;

    // Validate required fields
    if (!sub_code || !teacher_id || !section_id || !yearlevel || !school_year) {
      throw new BadRequestError('All fields are required');
    }

    const assignment = await Assignment.create({
      sub_code,
      teacher_id,
      section_id,
      yearlevel,
      school_year,
    });

    return successResponse(res, 'Assignment created successfully', assignment, 201);
  } catch (error) {
    next(error);
  }
};

/**
 * Bulk create assignments
 * POST /api/assignments/bulk
 */
exports.bulkCreateAssignments = async (req, res, next) => {
  try {
    const { sub_code, yearlevel, school_year, teacher_id, section_ids } = req.body;

    // Validate required fields
    if (!sub_code || !yearlevel || !school_year || !teacher_id || !section_ids) {
      throw new BadRequestError('All fields are required');
    }

    if (!Array.isArray(section_ids) || section_ids.length === 0) {
      throw new BadRequestError('section_ids must be a non-empty array');
    }

    const assignments = await Assignment.bulkCreate(
      sub_code,
      yearlevel,
      school_year,
      teacher_id,
      section_ids
    );

    return successResponse(
      res,
      `${assignments.length} assignments created successfully`,
      assignments,
      201
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Update assignment (change teacher)
 * PUT /api/assignments/:assignmentId
 */
exports.updateAssignment = async (req, res, next) => {
  try {
    const { assignmentId } = req.params;
    const { teacher_id } = req.body;

    if (!teacher_id) {
      throw new BadRequestError('Teacher ID is required');
    }

    const assignment = await Assignment.update(assignmentId, { teacher_id });

    return successResponse(res, 'Assignment updated successfully', assignment, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Delete assignment
 * DELETE /api/assignments/:assignmentId
 */
exports.deleteAssignment = async (req, res, next) => {
  try {
    const { assignmentId } = req.params;

    await Assignment.delete(assignmentId);

    return successResponse(res, 'Assignment deleted successfully', null, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get my assignments (for logged-in teacher)
 * GET /api/assignments/my-assignments
 */
exports.getMyAssignments = async (req, res, next) => {
  try {
    const { userId, role } = req.user;

    // Check if user is teacher or adviser
    if (role !== ROLES.TEACHER && role !== ROLES.ADVISER && role !== ROLES.ADMIN) {
      throw new BadRequestError('This endpoint is only for teachers and advisers');
    }

    const assignments = await Assignment.findByTeacher(userId);

    return successResponse(res, 'Your assignments retrieved successfully', assignments, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get assignment statistics
 * GET /api/assignments/stats
 */
exports.getAssignmentStats = async (req, res, next) => {
  try {
    const { school_year } = req.query;

    const stats = {
      total: await Assignment.getTotalCount({ school_year }),
    };

    return successResponse(res, 'Assignment statistics retrieved successfully', stats, 200);
  } catch (error) {
    next(error);
  }
};