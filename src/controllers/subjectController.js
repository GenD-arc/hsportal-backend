const Subject = require('../models/Subject');
const { successResponse } = require('../utils/responseHandler');
const { BadRequestError, NotFoundError } = require('../utils/errorTypes');
const { ROLES } = require('../config/constants');

/**
 * Get all subjects
 * GET /api/subjects
 */
exports.getAllSubjects = async (req, res, next) => {
  try {
    const { yearlevel, school_year, teacher_id } = req.query;

    const filters = {};
    if (yearlevel) filters.yearlevel = yearlevel;
    if (school_year) filters.school_year = school_year;
    if (teacher_id) filters.teacher_id = teacher_id;

    const subjects = await Subject.findAll(filters);

    return successResponse(res, 'Subjects retrieved successfully', subjects, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get subject by code, year level, and school year
 * GET /api/subjects/:subCode/:yearLevel/:schoolYear
 */
exports.getSubjectById = async (req, res, next) => {
  try {
    const { subCode, yearLevel, schoolYear } = req.params;

    const subject = await Subject.findById(subCode, yearLevel, schoolYear);

    if (!subject) {
      throw new NotFoundError('Subject not found');
    }

    return successResponse(res, 'Subject retrieved successfully', subject, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get subject with assignments
 * GET /api/subjects/:subCode/:yearLevel/:schoolYear/assignments
 */
exports.getSubjectWithAssignments = async (req, res, next) => {
  try {
    const { subCode, yearLevel, schoolYear } = req.params;

    const subjectWithAssignments = await Subject.getSubjectWithAssignments(
      subCode,
      yearLevel,
      schoolYear
    );

    return successResponse(
      res,
      'Subject with assignments retrieved successfully',
      subjectWithAssignments,
      200
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Get subjects by year level
 * GET /api/subjects/year-level/:yearLevel
 */
exports.getSubjectsByYearLevel = async (req, res, next) => {
  try {
    const { yearLevel } = req.params;
    const { school_year } = req.query;

    const subjects = await Subject.findByYearLevel(yearLevel, school_year);

    return successResponse(
      res,
      `Subjects for year level ${yearLevel} retrieved successfully`,
      subjects,
      200
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Get subjects by school year
 * GET /api/subjects/school-year/:schoolYear
 */
exports.getSubjectsBySchoolYear = async (req, res, next) => {
  try {
    const { schoolYear } = req.params;

    const subjects = await Subject.findBySchoolYear(schoolYear);

    return successResponse(
      res,
      `Subjects for school year ${schoolYear} retrieved successfully`,
      subjects,
      200
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Get subjects by teacher
 * GET /api/subjects/teacher/:teacherId
 */
exports.getSubjectsByTeacher = async (req, res, next) => {
  try {
    const { teacherId } = req.params;
    const { school_year } = req.query;

    const subjects = await Subject.findByTeacher(teacherId, school_year);

    return successResponse(res, 'Teacher subjects retrieved successfully', subjects, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get subjects without teacher
 * GET /api/subjects/without-teacher
 */
exports.getSubjectsWithoutTeacher = async (req, res, next) => {
  try {
    const { school_year } = req.query;

    const subjects = await Subject.findWithoutTeacher(school_year);

    return successResponse(res, 'Subjects without teacher retrieved successfully', subjects, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Create new subject
 * POST /api/subjects
 */
exports.createSubject = async (req, res, next) => {
  try {
    const { sub_code, sub_name, teacher_id, yearlevel, school_year, description, units } =
      req.body;

    // Validate required fields
    if (!sub_code || !sub_name || !yearlevel || !school_year) {
      throw new BadRequestError(
        'Subject code, name, year level, and school year are required'
      );
    }

    const subject = await Subject.create({
      sub_code,
      sub_name,
      teacher_id,
      yearlevel,
      school_year,
      description,
      units: units || 1.0,
    });

    return successResponse(res, 'Subject created successfully', subject, 201);
  } catch (error) {
    next(error);
  }
};

/**
 * Update subject
 * PUT /api/subjects/:subCode/:yearLevel/:schoolYear
 */
exports.updateSubject = async (req, res, next) => {
  try {
    const { subCode, yearLevel, schoolYear } = req.params;
    const updateData = req.body;

    const subject = await Subject.update(subCode, yearLevel, schoolYear, updateData);

    return successResponse(res, 'Subject updated successfully', subject, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Delete subject
 * DELETE /api/subjects/:subCode/:yearLevel/:schoolYear
 */
exports.deleteSubject = async (req, res, next) => {
  try {
    const { subCode, yearLevel, schoolYear } = req.params;

    await Subject.delete(subCode, yearLevel, schoolYear);

    return successResponse(res, 'Subject deleted successfully', null, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Assign teacher to subject
 * PATCH /api/subjects/:subCode/:yearLevel/:schoolYear/assign-teacher
 */
exports.assignTeacher = async (req, res, next) => {
  try {
    const { subCode, yearLevel, schoolYear } = req.params;
    const { teacher_id } = req.body;

    if (!teacher_id) {
      throw new BadRequestError('Teacher ID is required');
    }

    const subject = await Subject.assignTeacher(subCode, yearLevel, schoolYear, teacher_id);

    return successResponse(res, 'Teacher assigned successfully', subject, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Remove teacher from subject
 * PATCH /api/subjects/:subCode/:yearLevel/:schoolYear/remove-teacher
 */
exports.removeTeacher = async (req, res, next) => {
  try {
    const { subCode, yearLevel, schoolYear } = req.params;

    const subject = await Subject.removeTeacher(subCode, yearLevel, schoolYear);

    return successResponse(res, 'Teacher removed successfully', subject, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get subject statistics
 * GET /api/subjects/stats
 */
exports.getSubjectStats = async (req, res, next) => {
  try {
    const { school_year } = req.query;

    const stats = {
      total: await Subject.getTotalCount({ school_year }),
      withoutTeacher: (await Subject.findWithoutTeacher(school_year)).length,
      byYearLevel: {
        grade7: await Subject.countByYearLevel('7', school_year),
        grade8: await Subject.countByYearLevel('8', school_year),
        grade9: await Subject.countByYearLevel('9', school_year),
        grade10: await Subject.countByYearLevel('10', school_year),
        grade11: await Subject.countByYearLevel('11', school_year),
        grade12: await Subject.countByYearLevel('12', school_year),
      },
    };

    return successResponse(res, 'Subject statistics retrieved successfully', stats, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get my subjects (for logged-in teacher)
 * GET /api/subjects/my-subjects
 */
exports.getMySubjects = async (req, res, next) => {
  try {
    const { userId, role } = req.user;

    // Check if user is teacher or adviser
    if (role !== ROLES.TEACHER && role !== ROLES.ADVISER && role !== ROLES.ADMIN) {
      throw new BadRequestError('This endpoint is only for teachers and advisers');
    }

    const subjects = await Subject.findByTeacher(userId);

    return successResponse(res, 'Your subjects retrieved successfully', subjects, 200);
  } catch (error) {
    next(error);
  }
};