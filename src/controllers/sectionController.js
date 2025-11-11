const Section = require('../models/Section');
const { successResponse } = require('../utils/responseHandler');
const { BadRequestError, NotFoundError } = require('../utils/errorTypes');
const { ROLES } = require('../config/constants');

/**
 * Get all sections
 * GET /api/sections
 */
exports.getAllSections = async (req, res, next) => {
  try {
    const { yearlevel, school_year, adviser_id } = req.query;

    const filters = {};
    if (yearlevel) filters.yearlevel = yearlevel;
    if (school_year) filters.school_year = school_year;
    if (adviser_id) filters.adviser_id = adviser_id;

    const sections = await Section.findAll(filters);

    return successResponse(res, 'Sections retrieved successfully', sections, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get section by ID
 * GET /api/sections/:sectionId
 */
exports.getSectionById = async (req, res, next) => {
  try {
    const { sectionId } = req.params;

    const section = await Section.findById(sectionId);

    if (!section) {
      throw new NotFoundError('Section not found');
    }

    return successResponse(res, 'Section retrieved successfully', section, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get section with students
 * GET /api/sections/:sectionId/students
 */
exports.getSectionWithStudents = async (req, res, next) => {
  try {
    const { sectionId } = req.params;

    const sectionWithStudents = await Section.getSectionWithStudents(sectionId);

    return successResponse(
      res,
      'Section with students retrieved successfully',
      sectionWithStudents,
      200
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Get sections by year level
 * GET /api/sections/year-level/:yearLevel
 */
exports.getSectionsByYearLevel = async (req, res, next) => {
  try {
    const { yearLevel } = req.params;
    const { school_year } = req.query;

    const sections = await Section.findByYearLevel(yearLevel, school_year);

    return successResponse(
      res,
      `Sections for year level ${yearLevel} retrieved successfully`,
      sections,
      200
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Get sections by school year
 * GET /api/sections/school-year/:schoolYear
 */
exports.getSectionsBySchoolYear = async (req, res, next) => {
  try {
    const { schoolYear } = req.params;

    const sections = await Section.findBySchoolYear(schoolYear);

    return successResponse(
      res,
      `Sections for school year ${schoolYear} retrieved successfully`,
      sections,
      200
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Get sections by adviser
 * GET /api/sections/adviser/:adviserId
 */
exports.getSectionsByAdviser = async (req, res, next) => {
  try {
    const { adviserId } = req.params;

    const sections = await Section.findByAdviser(adviserId);

    return successResponse(res, 'Adviser sections retrieved successfully', sections, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get sections without adviser
 * GET /api/sections/without-adviser
 */
exports.getSectionsWithoutAdviser = async (req, res, next) => {
  try {
    const { school_year } = req.query;

    const sections = await Section.findWithoutAdviser(school_year);

    return successResponse(res, 'Sections without adviser retrieved successfully', sections, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Create new section
 * POST /api/sections
 */
exports.createSection = async (req, res, next) => {
  try {
    const { section_name, yearlevel, school_year, adviser_id, max_capacity } = req.body;

    // Validate required fields
    if (!section_name || !yearlevel || !school_year) {
      throw new BadRequestError('Section name, year level, and school year are required');
    }

    const section = await Section.create({
      section_name,
      yearlevel,
      school_year,
      adviser_id,
      max_capacity: max_capacity || 50,
    });

    return successResponse(res, 'Section created successfully', section, 201);
  } catch (error) {
    next(error);
  }
};

/**
 * Update section
 * PUT /api/sections/:sectionId
 */
exports.updateSection = async (req, res, next) => {
  try {
    const { sectionId } = req.params;
    const updateData = req.body;

    const section = await Section.update(sectionId, updateData);

    return successResponse(res, 'Section updated successfully', section, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Delete section
 * DELETE /api/sections/:sectionId
 */
exports.deleteSection = async (req, res, next) => {
  try {
    const { sectionId } = req.params;

    await Section.delete(sectionId);

    return successResponse(res, 'Section deleted successfully', null, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Assign adviser to section
 * PATCH /api/sections/:sectionId/assign-adviser
 */
exports.assignAdviser = async (req, res, next) => {
  try {
    const { sectionId } = req.params;
    const { adviser_id } = req.body;

    if (!adviser_id) {
      throw new BadRequestError('Adviser ID is required');
    }

    const section = await Section.assignAdviser(sectionId, adviser_id);

    return successResponse(res, 'Adviser assigned successfully', section, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Remove adviser from section
 * PATCH /api/sections/:sectionId/remove-adviser
 */
exports.removeAdviser = async (req, res, next) => {
  try {
    const { sectionId } = req.params;

    const section = await Section.removeAdviser(sectionId);

    return successResponse(res, 'Adviser removed successfully', section, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get section statistics
 * GET /api/sections/stats
 */
exports.getSectionStats = async (req, res, next) => {
  try {
    const { school_year } = req.query;

    const stats = {
      total: await Section.getTotalCount({ school_year }),
      withoutAdviser: (await Section.findWithoutAdviser(school_year)).length,
      byYearLevel: {
        grade7: await Section.countByYearLevel('7', school_year),
        grade8: await Section.countByYearLevel('8', school_year),
        grade9: await Section.countByYearLevel('9', school_year),
        grade10: await Section.countByYearLevel('10', school_year),
        grade11: await Section.countByYearLevel('11', school_year),
        grade12: await Section.countByYearLevel('12', school_year),
      },
    };

    return successResponse(res, 'Section statistics retrieved successfully', stats, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get my advisee sections (for logged-in adviser)
 * GET /api/sections/my-sections
 */
exports.getMySections = async (req, res, next) => {
  try {
    const { userId, role } = req.user;

    // Check if user is adviser
    if (role !== ROLES.ADVISER && role !== ROLES.ADMIN) {
      throw new BadRequestError('This endpoint is only for advisers');
    }

    const sections = await Section.findByAdviser(userId);

    return successResponse(res, 'Your sections retrieved successfully', sections, 200);
  } catch (error) {
    next(error);
  }
};