const GradingPeriod = require('../models/GradingPeriod');
const { successResponse } = require('../utils/responseHandler');
const { BadRequestError, NotFoundError } = require('../utils/errorTypes');

/**
 * Get all grading periods
 * GET /api/grading-periods
 */
exports.getAllGradingPeriods = async (req, res, next) => {
  try {
    const { school_year, yearlevel, is_open, period_type } = req.query;

    const filters = {};
    if (school_year) filters.school_year = school_year;
    if (yearlevel) filters.yearlevel = yearlevel;
    if (is_open !== undefined) filters.is_open = is_open === 'true' || is_open === '1' ? 1 : 0;
    if (period_type) filters.period_type = period_type;

    const periods = await GradingPeriod.findAll(filters);

    return successResponse(res, 'Grading periods retrieved successfully', periods, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get grading period by ID
 * GET /api/grading-periods/:periodId
 */
exports.getGradingPeriodById = async (req, res, next) => {
  try {
    const { periodId } = req.params;

    const period = await GradingPeriod.findById(periodId);

    if (!period) {
      throw new NotFoundError('Grading period not found');
    }

    return successResponse(res, 'Grading period retrieved successfully', period, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get grading period with statistics
 * GET /api/grading-periods/:periodId/stats
 */
exports.getGradingPeriodWithStats = async (req, res, next) => {
  try {
    const { periodId } = req.params;

    const periodWithStats = await GradingPeriod.getWithStats(periodId);

    return successResponse(
      res,
      'Grading period with statistics retrieved successfully',
      periodWithStats,
      200
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Get grading periods by school year and level
 * GET /api/grading-periods/school-year/:schoolYear/level/:yearLevel
 */
exports.getGradingPeriodsBySchoolYearAndLevel = async (req, res, next) => {
  try {
    const { schoolYear, yearLevel } = req.params;

    const periods = await GradingPeriod.findBySchoolYearAndLevel(schoolYear, yearLevel);

    return successResponse(res, 'Grading periods retrieved successfully', periods, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get open grading periods
 * GET /api/grading-periods/open
 */
exports.getOpenGradingPeriods = async (req, res, next) => {
  try {
    const { school_year, yearlevel } = req.query;

    const filters = {};
    if (school_year) filters.school_year = school_year;
    if (yearlevel) filters.yearlevel = yearlevel;

    const periods = await GradingPeriod.getOpen(filters);

    return successResponse(res, 'Open grading periods retrieved successfully', periods, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get current grading period
 * GET /api/grading-periods/current/:yearLevel/:schoolYear
 */
exports.getCurrentGradingPeriod = async (req, res, next) => {
  try {
    const { yearLevel, schoolYear } = req.params;

    const period = await GradingPeriod.getCurrent(yearLevel, schoolYear);

    if (!period) {
      throw new NotFoundError('No current grading period found for the specified criteria');
    }

    return successResponse(res, 'Current grading period retrieved successfully', period, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Create new grading period
 * POST /api/grading-periods
 */
exports.createGradingPeriod = async (req, res, next) => {
  try {
    const {
      school_year,
      yearlevel,
      grading_period,
      period_type,
      period_sequence,
      start_date,
      end_date,
      grade_input_start,
      grade_input_end,
      is_open,
    } = req.body;

    // Validate required fields
    if (
      !school_year ||
      !yearlevel ||
      !grading_period ||
      !period_type ||
      !period_sequence ||
      !start_date ||
      !end_date
    ) {
      throw new BadRequestError('All required fields must be provided');
    }

    const period = await GradingPeriod.create({
      school_year,
      yearlevel,
      grading_period,
      period_type,
      period_sequence,
      start_date,
      end_date,
      grade_input_start,
      grade_input_end,
      is_open: is_open || 0,
    });

    return successResponse(res, 'Grading period created successfully', period, 201);
  } catch (error) {
    next(error);
  }
};

/**
 * Update grading period
 * PUT /api/grading-periods/:periodId
 */
exports.updateGradingPeriod = async (req, res, next) => {
  try {
    const { periodId } = req.params;
    const updateData = req.body;

    const period = await GradingPeriod.update(periodId, updateData);

    return successResponse(res, 'Grading period updated successfully', period, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Delete grading period
 * DELETE /api/grading-periods/:periodId
 */
exports.deleteGradingPeriod = async (req, res, next) => {
  try {
    const { periodId } = req.params;

    await GradingPeriod.delete(periodId);

    return successResponse(res, 'Grading period deleted successfully', null, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Open grading period
 * PATCH /api/grading-periods/:periodId/open
 */
exports.openGradingPeriod = async (req, res, next) => {
  try {
    const { periodId } = req.params;

    const period = await GradingPeriod.open(periodId);

    return successResponse(res, 'Grading period opened successfully', period, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Close grading period
 * PATCH /api/grading-periods/:periodId/close
 */
exports.closeGradingPeriod = async (req, res, next) => {
  try {
    const { periodId } = req.params;

    const period = await GradingPeriod.close(periodId);

    return successResponse(res, 'Grading period closed successfully', period, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Check if grade input is allowed
 * GET /api/grading-periods/:periodId/check-input
 */
exports.checkGradeInput = async (req, res, next) => {
  try {
    const { periodId } = req.params;

    const result = await GradingPeriod.isGradeInputAllowed(periodId);

    return successResponse(res, 'Grade input status checked successfully', result, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get grading period statistics
 * GET /api/grading-periods/stats
 */
exports.getGradingPeriodStats = async (req, res, next) => {
  try {
    const { school_year } = req.query;

    const stats = {
      total: await GradingPeriod.getTotalCount({ school_year }),
      open: (await GradingPeriod.getOpen({ school_year })).length,
    };

    return successResponse(res, 'Grading period statistics retrieved successfully', stats, 200);
  } catch (error) {
    next(error);
  }
};