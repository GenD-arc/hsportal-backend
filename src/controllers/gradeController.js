const Grade = require('../models/Grade');
const GradingPeriod = require('../models/GradingPeriod');
const GradeCalculationService = require('../services/gradeCalculationService');
const { successResponse } = require('../utils/responseHandler');
const { BadRequestError, NotFoundError, ForbiddenError } = require('../utils/errorTypes');
const { ROLES } = require('../config/constants');

/**
 * Get all grades
 * GET /api/grades
 */
exports.getAllGrades = async (req, res, next) => {
  try {
    const {
      user_id,
      sub_code,
      teacher_id,
      section_id,
      yearlevel,
      school_year,
      period_id,
      grading_period,
    } = req.query;

    const filters = {};
    if (user_id) filters.user_id = user_id;
    if (sub_code) filters.sub_code = sub_code;
    if (teacher_id) filters.teacher_id = teacher_id;
    if (section_id) filters.section_id = section_id;
    if (yearlevel) filters.yearlevel = yearlevel;
    if (school_year) filters.school_year = school_year;
    if (period_id) filters.period_id = period_id;
    if (grading_period) filters.grading_period = grading_period;

    const grades = await Grade.findAll(filters);

    return successResponse(res, 'Grades retrieved successfully', grades, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get grade by ID
 * GET /api/grades/:gradeId
 */
exports.getGradeById = async (req, res, next) => {
  try {
    const { gradeId } = req.params;

    const grade = await Grade.findById(gradeId);

    if (!grade) {
      throw new NotFoundError('Grade not found');
    }

    return successResponse(res, 'Grade retrieved successfully', grade, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get grades by student
 * GET /api/grades/student/:userId
 */
exports.getGradesByStudent = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { school_year, period_id } = req.query;

    const filters = {};
    if (school_year) filters.school_year = school_year;
    if (period_id) filters.period_id = period_id;

    const grades = await Grade.findByStudent(userId, filters);

    return successResponse(res, 'Student grades retrieved successfully', grades, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get grades by teacher
 * GET /api/grades/teacher/:teacherId
 */
exports.getGradesByTeacher = async (req, res, next) => {
  try {
    const { teacherId } = req.params;
    const { school_year, period_id, section_id } = req.query;

    const filters = {};
    if (school_year) filters.school_year = school_year;
    if (period_id) filters.period_id = period_id;
    if (section_id) filters.section_id = section_id;

    const grades = await Grade.findByTeacher(teacherId, filters);

    return successResponse(res, 'Teacher grades retrieved successfully', grades, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get grades by section and subject
 * GET /api/grades/section/:sectionId/subject/:subCode/period/:periodId
 */
exports.getGradesBySectionAndSubject = async (req, res, next) => {
  try {
    const { sectionId, subCode, periodId } = req.params;

    const grades = await Grade.findBySectionAndSubject(sectionId, subCode, periodId);

    // Get section statistics
    const statistics = await GradeCalculationService.getSectionStatistics(
      sectionId,
      subCode,
      periodId
    );

    return successResponse(
      res,
      'Section grades retrieved successfully',
      {
        grades,
        statistics,
      },
      200
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Create new grade
 * POST /api/grades
 */
exports.createGrade = async (req, res, next) => {
  try {
    const {
      user_id,
      sub_code,
      teacher_id,
      section_id,
      yearlevel,
      school_year,
      period_id,
      grading_period,
      final_grade,
    } = req.body;

    // Validate required fields
    if (!user_id || !sub_code || !yearlevel || !school_year || !period_id || !grading_period) {
      throw new BadRequestError('Required fields are missing');
    }

    // Validate grade
    if (final_grade !== null && final_grade !== undefined) {
      const validation = GradeCalculationService.validateGrade(final_grade);
      if (!validation.valid) {
        throw new BadRequestError(validation.message);
      }
    }

    // Check if grading period allows input
    const inputCheck = await GradingPeriod.isGradeInputAllowed(period_id);
    if (!inputCheck.allowed) {
      throw new ForbiddenError(inputCheck.reason);
    }

    const grade = await Grade.create({
      user_id,
      sub_code,
      teacher_id: teacher_id || req.user.userId,
      section_id,
      yearlevel,
      school_year,
      period_id,
      grading_period,
      final_grade,
    });

    return successResponse(res, 'Grade created successfully', grade, 201);
  } catch (error) {
    next(error);
  }
};

/**
 * Update grade
 * PUT /api/grades/:gradeId
 */
exports.updateGrade = async (req, res, next) => {
  try {
    const { gradeId } = req.params;
    const { final_grade } = req.body;

    // Get existing grade
    const existingGrade = await Grade.findById(gradeId);
    if (!existingGrade) {
      throw new NotFoundError('Grade not found');
    }

    // Validate grade
    if (final_grade !== null && final_grade !== undefined) {
      const validation = GradeCalculationService.validateGrade(final_grade);
      if (!validation.valid) {
        throw new BadRequestError(validation.message);
      }
    }

    // Check if grading period allows input
    const inputCheck = await GradingPeriod.isGradeInputAllowed(existingGrade.period_id);
    if (!inputCheck.allowed) {
      throw new ForbiddenError(inputCheck.reason);
    }

    const grade = await Grade.update(gradeId, { final_grade });

    return successResponse(res, 'Grade updated successfully', grade, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Delete grade
 * DELETE /api/grades/:gradeId
 */
exports.deleteGrade = async (req, res, next) => {
  try {
    const { gradeId } = req.params;

    await Grade.delete(gradeId);

    return successResponse(res, 'Grade deleted successfully', null, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Bulk create/update grades
 * POST /api/grades/bulk
 */
exports.bulkCreateGrades = async (req, res, next) => {
  try {
    const { grades, period_id } = req.body;

    // Validate input
    if (!grades || !Array.isArray(grades) || grades.length === 0) {
      throw new BadRequestError('Grades array is required and must not be empty');
    }

    if (!period_id) {
      throw new BadRequestError('Period ID is required');
    }

    // Validate all grades
    const validation = GradeCalculationService.validateBulkGrades(grades);
    if (!validation.valid) {
      throw new BadRequestError('Grade validation failed', 400, validation.errors);
    }

    // Check if grading period allows input
    const inputCheck = await GradingPeriod.isGradeInputAllowed(period_id);
    if (!inputCheck.allowed) {
      throw new ForbiddenError(inputCheck.reason);
    }

    const createdGrades = await Grade.bulkCreate(grades);

    return successResponse(
      res,
      `${createdGrades.length} grades processed successfully`,
      createdGrades,
      201
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Get student's average for a grading period
 * GET /api/grades/student/:userId/average
 */
exports.getStudentAverage = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { period_id, school_year } = req.query;

    if (!period_id || !school_year) {
      throw new BadRequestError('Period ID and school year are required');
    }

    const result = await GradeCalculationService.calculateStudentAverage(
      userId,
      period_id,
      school_year
    );

    const achievement = GradeCalculationService.determineAchievement(result.average);

    return successResponse(
      res,
      'Student average calculated successfully',
      {
        ...result,
        achievement,
      },
      200
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Get section statistics for a subject
 * GET /api/grades/section/:sectionId/subject/:subCode/period/:periodId/statistics
 */
exports.getSectionStatistics = async (req, res, next) => {
  try {
    const { sectionId, subCode, periodId } = req.params;

    const statistics = await GradeCalculationService.getSectionStatistics(
      sectionId,
      subCode,
      periodId
    );

    return successResponse(res, 'Section statistics retrieved successfully', statistics, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get my grades (for logged-in student)
 * GET /api/grades/my-grades
 */
exports.getMyGrades = async (req, res, next) => {
  try {
    const { userId, role } = req.user;

    // Check if user is a student
    if (role !== ROLES.STUDENT) {
      throw new BadRequestError('This endpoint is only for students');
    }

    const { school_year, period_id } = req.query;

    const filters = {};
    if (school_year) filters.school_year = school_year;
    if (period_id) filters.period_id = period_id;

    const grades = await Grade.findByStudent(userId, filters);

    // Get average if period_id is provided
    let average = null;
    let achievement = null;

    if (period_id && school_year) {
      const avgResult = await GradeCalculationService.calculateStudentAverage(
        userId,
        period_id,
        school_year
      );
      average = avgResult.average;
      achievement = GradeCalculationService.determineAchievement(average);
    }

    return successResponse(
      res,
      'Your grades retrieved successfully',
      {
        grades,
        average,
        achievement,
      },
      200
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Get my teaching grades (for logged-in teacher)
 * GET /api/grades/my-teaching-grades
 */
exports.getMyTeachingGrades = async (req, res, next) => {
  try {
    const { userId, role } = req.user;

    // Check if user is teacher or adviser
    if (role !== ROLES.TEACHER && role !== ROLES.ADVISER && role !== ROLES.ADMIN) {
      throw new BadRequestError('This endpoint is only for teachers and advisers');
    }

    const { school_year, period_id, section_id } = req.query;

    const filters = {};
    if (school_year) filters.school_year = school_year;
    if (period_id) filters.period_id = period_id;
    if (section_id) filters.section_id = section_id;

    const grades = await Grade.findByTeacher(userId, filters);

    return successResponse(res, 'Your teaching grades retrieved successfully', grades, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get grade statistics
 * GET /api/grades/stats
 */
exports.getGradeStats = async (req, res, next) => {
  try {
    const { school_year, period_id, yearlevel } = req.query;

    const filters = {};
    if (school_year) filters.school_year = school_year;
    if (period_id) filters.period_id = period_id;
    if (yearlevel) filters.yearlevel = yearlevel;

    const stats = {
      total: await Grade.getTotalCount(filters),
    };

    return successResponse(res, 'Grade statistics retrieved successfully', stats, 200);
  } catch (error) {
    next(error);
  }
};