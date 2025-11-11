const Student = require('../models/Student');
const User = require('../models/User');
const { successResponse, errorResponse } = require('../utils/responseHandler');
const { BadRequestError, NotFoundError } = require('../utils/errorTypes');
const { ROLES, ENROLLMENT_STATUS } = require('../config/constants');
const { isJHS, isSHS } = require('../utils/helpers');

/**
 * Get all students
 * GET /api/students
 */
exports.getAllStudents = async (req, res, next) => {
  try {
    const { yearlevel, section_id, strand, status_enroll, gender } = req.query;

    const filters = {};
    if (yearlevel) filters.yearlevel = yearlevel;
    if (section_id) filters.section_id = section_id;
    if (strand) filters.strand = strand;
    if (status_enroll) filters.status_enroll = status_enroll;
    if (gender) filters.gender = gender;

    const students = await Student.findAll(filters);

    return successResponse(res, 'Students retrieved successfully', students, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get student by ID
 * GET /api/students/:userId
 */
exports.getStudentById = async (req, res, next) => {
  try {
    const { userId } = req.params;

    const student = await Student.findById(userId);

    if (!student) {
      throw new NotFoundError('Student not found');
    }

    return successResponse(res, 'Student retrieved successfully', student, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get students by year level
 * GET /api/students/year-level/:yearLevel
 */
exports.getStudentsByYearLevel = async (req, res, next) => {
  try {
    const { yearLevel } = req.params;

    const students = await Student.findByYearLevel(yearLevel);

    return successResponse(
      res,
      `Students in year level ${yearLevel} retrieved successfully`,
      students,
      200
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Get students by section
 * GET /api/students/section/:sectionId
 */
exports.getStudentsBySection = async (req, res, next) => {
  try {
    const { sectionId } = req.params;

    const students = await Student.findBySection(sectionId);

    return successResponse(
      res,
      'Students in section retrieved successfully',
      students,
      200
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Get students by strand (SHS only)
 * GET /api/students/strand/:strand
 */
exports.getStudentsByStrand = async (req, res, next) => {
  try {
    const { strand } = req.params;

    const students = await Student.findByStrand(strand);

    return successResponse(
      res,
      `Students in ${strand} strand retrieved successfully`,
      students,
      200
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Create new student
 * POST /api/students
 */
exports.createStudent = async (req, res, next) => {
  try {
    const {
      email,
      password,
      fname,
      lname,
      mname,
      gender,
      date_of_birth,
      yearlevel,
      section_id,
      strand,
      position,
      status_enroll,
    } = req.body;

    // Validate required fields
    if (!email || !password || !fname || !lname || !gender || !yearlevel) {
      throw new BadRequestError(
        'Email, password, first name, last name, gender, and year level are required'
      );
    }

    // Validate strand based on year level
    if (isJHS(yearlevel) && strand && strand !== 'N/A') {
      throw new BadRequestError('JHS students (Grades 7-10) cannot have a strand');
    }

    if (isSHS(yearlevel) && (!strand || strand === 'N/A')) {
      throw new BadRequestError('SHS students (Grades 11-12) must have a strand');
    }

    // Generate student ID
    const students = await User.findByRole(ROLES.STUDENT);
    const lastId = students.length > 0 ? parseInt(students[0].user_id.split('-')[1]) || 0 : 0;
    const userId = `SID-${String(lastId + 1).padStart(3, '0')}`;

    // Create user account
    await User.create({
      user_id: userId,
      email,
      password,
      role: ROLES.STUDENT,
      status: 'active',
    });

    // Create student profile
    const student = await Student.create({
      user_id: userId,
      fname,
      lname,
      mname,
      email,
      gender,
      date_of_birth,
      yearlevel,
      section_id,
      strand: isJHS(yearlevel) ? null : strand,
      position: position || 'n/a',
      status_enroll: status_enroll || ENROLLMENT_STATUS.ENROLLED,
    });

    return successResponse(res, 'Student created successfully', student, 201);
  } catch (error) {
    next(error);
  }
};

/**
 * Update student
 * PUT /api/students/:userId
 */
exports.updateStudent = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const updateData = req.body;

    // Validate strand if year level is being updated
    if (updateData.yearlevel) {
      if (isJHS(updateData.yearlevel) && updateData.strand && updateData.strand !== 'N/A') {
        throw new BadRequestError('JHS students cannot have a strand');
      }

      if (isSHS(updateData.yearlevel) && (!updateData.strand || updateData.strand === 'N/A')) {
        throw new BadRequestError('SHS students must have a strand');
      }
    }

    const student = await Student.update(userId, updateData);

    // Update email in tblusers if provided
    if (updateData.email) {
      await User.update(userId, { email: updateData.email });
    }

    return successResponse(res, 'Student updated successfully', student, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Delete student
 * DELETE /api/students/:userId
 */
exports.deleteStudent = async (req, res, next) => {
  try {
    const { userId } = req.params;

    await Student.delete(userId);
    await User.delete(userId);

    return successResponse(res, 'Student deleted successfully', null, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Assign student to section
 * PATCH /api/students/:userId/assign-section
 */
exports.assignToSection = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { section_id } = req.body;

    if (!section_id) {
      throw new BadRequestError('Section ID is required');
    }

    const student = await Student.assignToSection(userId, section_id);

    return successResponse(res, 'Student assigned to section successfully', student, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Remove student from section
 * PATCH /api/students/:userId/remove-section
 */
exports.removeFromSection = async (req, res, next) => {
  try {
    const { userId } = req.params;

    const student = await Student.removeFromSection(userId);

    return successResponse(res, 'Student removed from section successfully', student, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Update student enrollment status
 * PATCH /api/students/:userId/enrollment-status
 */
exports.updateEnrollmentStatus = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { status_enroll } = req.body;

    if (!status_enroll) {
      throw new BadRequestError('Enrollment status is required');
    }

    // Validate status
    const validStatuses = Object.values(ENROLLMENT_STATUS);
    if (!validStatuses.includes(status_enroll)) {
      throw new BadRequestError('Invalid enrollment status');
    }

    const student = await Student.update(userId, { status_enroll });

    return successResponse(
      res,
      'Student enrollment status updated successfully',
      student,
      200
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Get student statistics
 * GET /api/students/stats
 */
exports.getStudentStats = async (req, res, next) => {
  try {
    const stats = {
      total: await Student.getTotalCount(),
      enrolled: await Student.getTotalCount({ status_enroll: ENROLLMENT_STATUS.ENROLLED }),
      notEnrolled: await Student.getTotalCount({
        status_enroll: ENROLLMENT_STATUS.NOT_ENROLLED,
      }),
      transferred: await Student.getTotalCount({ status_enroll: ENROLLMENT_STATUS.TRANSFERRED }),
      dropped: await Student.getTotalCount({ status_enroll: ENROLLMENT_STATUS.DROPPED }),
      graduated: await Student.getTotalCount({ status_enroll: ENROLLMENT_STATUS.GRADUATED }),
      byYearLevel: {
        grade7: await Student.countByYearLevel('7'),
        grade8: await Student.countByYearLevel('8'),
        grade9: await Student.countByYearLevel('9'),
        grade10: await Student.countByYearLevel('10'),
        grade11: await Student.countByYearLevel('11'),
        grade12: await Student.countByYearLevel('12'),
      },
    };

    return successResponse(res, 'Student statistics retrieved successfully', stats, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get current user's student profile
 * GET /api/students/me
 */
exports.getMyProfile = async (req, res, next) => {
  try {
    const { userId, role } = req.user;

    // Check if user is a student
    if (role !== ROLES.STUDENT) {
      throw new BadRequestError('This endpoint is only for students');
    }

    const student = await Student.findById(userId);

    if (!student) {
      throw new NotFoundError('Student profile not found');
    }

    return successResponse(res, 'Student profile retrieved successfully', student, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Update current user's student profile
 * PUT /api/students/me
 */
exports.updateMyProfile = async (req, res, next) => {
  try {
    const { userId, role } = req.user;

    // Check if user is a student
    if (role !== ROLES.STUDENT) {
      throw new BadRequestError('This endpoint is only for students');
    }

    // Students can only update limited fields
    const allowedFields = ['email', 'mname', 'date_of_birth'];
    const updateData = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    }

    if (Object.keys(updateData).length === 0) {
      throw new BadRequestError('No valid fields to update');
    }

    const student = await Student.update(userId, updateData);

    // Update email in tblusers if provided
    if (updateData.email) {
      await User.update(userId, { email: updateData.email });
    }

    return successResponse(res, 'Profile updated successfully', student, 200);
  } catch (error) {
    next(error);
  }
};