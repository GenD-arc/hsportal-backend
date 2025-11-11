const YearLevel = require('../models/YearLevel');
const { successResponse } = require('../utils/responseHandler');
const { NotFoundError } = require('../utils/errorTypes');

/**
 * Get all year levels
 * GET /api/year-levels
 */
exports.getAllYearLevels = async (req, res, next) => {
  try {
    const { level_category, grading_system } = req.query;

    const filters = {};
    if (level_category) filters.level_category = level_category;
    if (grading_system) filters.grading_system = grading_system;

    const yearLevels = await YearLevel.findAll(filters);

    return successResponse(res, 'Year levels retrieved successfully', yearLevels, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get year level by ID
 * GET /api/year-levels/:yearlevel
 */
exports.getYearLevelById = async (req, res, next) => {
  try {
    const { yearlevel } = req.params;

    const yearLevel = await YearLevel.findById(yearlevel);

    if (!yearLevel) {
      throw new NotFoundError('Year level not found');
    }

    return successResponse(res, 'Year level retrieved successfully', yearLevel, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get year level with statistics
 * GET /api/year-levels/:yearlevel/stats
 */
exports.getYearLevelWithStats = async (req, res, next) => {
  try {
    const { yearlevel } = req.params;

    const yearLevelWithStats = await YearLevel.getWithStats(yearlevel);

    return successResponse(
      res,
      'Year level with statistics retrieved successfully',
      yearLevelWithStats,
      200
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Get JHS year levels
 * GET /api/year-levels/jhs
 */
exports.getJHSYearLevels = async (req, res, next) => {
  try {
    const jhsLevels = await YearLevel.getJHS();

    return successResponse(res, 'JHS year levels retrieved successfully', jhsLevels, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get SHS year levels
 * GET /api/year-levels/shs
 */
exports.getSHSYearLevels = async (req, res, next) => {
  try {
    const shsLevels = await YearLevel.getSHS();

    return successResponse(res, 'SHS year levels retrieved successfully', shsLevels, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get year levels by grading system
 * GET /api/year-levels/grading-system/:gradingSystem
 */
exports.getYearLevelsByGradingSystem = async (req, res, next) => {
  try {
    const { gradingSystem } = req.params;

    const yearLevels = await YearLevel.findByGradingSystem(gradingSystem);

    return successResponse(
      res,
      `Year levels with ${gradingSystem} grading system retrieved successfully`,
      yearLevels,
      200
    );
  } catch (error) {
    next(error);
  }
};