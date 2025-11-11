const SchoolYear = require('../models/SchoolYear');
const { successResponse } = require('../utils/responseHandler');
const { BadRequestError, NotFoundError } = require('../utils/errorTypes');

/**
 * Get all school years
 * GET /api/school-years
 */
exports.getAllSchoolYears = async (req, res, next) => {
  try {
    const { is_active } = req.query;

    const filters = {};
    if (is_active !== undefined) {
      filters.is_active = is_active === 'true' || is_active === '1' ? 1 : 0;
    }

    const schoolYears = await SchoolYear.findAll(filters);

    return successResponse(res, 'School years retrieved successfully', schoolYears, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get school year by ID
 * GET /api/school-years/:schoolYear
 */
exports.getSchoolYearById = async (req, res, next) => {
  try {
    const { schoolYear } = req.params;

    const sy = await SchoolYear.findById(schoolYear);

    if (!sy) {
      throw new NotFoundError('School year not found');
    }

    return successResponse(res, 'School year retrieved successfully', sy, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get active school year
 * GET /api/school-years/active
 */
exports.getActiveSchoolYear = async (req, res, next) => {
  try {
    const activeSchoolYear = await SchoolYear.getActive();

    if (!activeSchoolYear) {
      throw new NotFoundError('No active school year found');
    }

    return successResponse(res, 'Active school year retrieved successfully', activeSchoolYear, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Create new school year
 * POST /api/school-years
 */
exports.createSchoolYear = async (req, res, next) => {
  try {
    const { school_year, start_date, end_date, is_active } = req.body;

    // Validate required fields
    if (!school_year || !start_date || !end_date) {
      throw new BadRequestError('School year, start date, and end date are required');
    }

    const schoolYear = await SchoolYear.create({
      school_year,
      start_date,
      end_date,
      is_active: is_active || 0,
    });

    return successResponse(res, 'School year created successfully', schoolYear, 201);
  } catch (error) {
    next(error);
  }
};

/**
 * Update school year
 * PUT /api/school-years/:schoolYear
 */
exports.updateSchoolYear = async (req, res, next) => {
  try {
    const { schoolYear } = req.params;
    const updateData = req.body;

    const updatedSchoolYear = await SchoolYear.update(schoolYear, updateData);

    return successResponse(res, 'School year updated successfully', updatedSchoolYear, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Delete school year
 * DELETE /api/school-years/:schoolYear
 */
exports.deleteSchoolYear = async (req, res, next) => {
  try {
    const { schoolYear } = req.params;

    await SchoolYear.delete(schoolYear);

    return successResponse(res, 'School year deleted successfully', null, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Set active school year
 * PATCH /api/school-years/:schoolYear/set-active
 */
exports.setActiveSchoolYear = async (req, res, next) => {
  try {
    const { schoolYear } = req.params;

    const activeSchoolYear = await SchoolYear.setActive(schoolYear);

    return successResponse(
      res,
      'School year set as active successfully',
      activeSchoolYear,
      200
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Get school year statistics
 * GET /api/school-years/stats
 */
exports.getSchoolYearStats = async (req, res, next) => {
  try {
    const stats = {
      total: await SchoolYear.getTotalCount(),
      active: await SchoolYear.getActive(),
    };

    return successResponse(res, 'School year statistics retrieved successfully', stats, 200);
  } catch (error) {
    next(error);
  }
};