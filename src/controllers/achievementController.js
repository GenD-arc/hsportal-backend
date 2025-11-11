const Achievement = require('../models/Achievement');
const { successResponse } = require('../utils/responseHandler');
const { BadRequestError, NotFoundError } = require('../utils/errorTypes');
const { ROLES } = require('../config/constants');

/**
 * Get all achievements
 * GET /api/achievements
 */
exports.getAllAchievements = async (req, res, next) => {
  try {
    const { user_id, school_year, yearlevel, period_id, grading_period, achievement } = req.query;

    const filters = {};
    if (user_id) filters.user_id = user_id;
    if (school_year) filters.school_year = school_year;
    if (yearlevel) filters.yearlevel = yearlevel;
    if (period_id) filters.period_id = period_id;
    if (grading_period) filters.grading_period = grading_period;
    if (achievement) filters.achievement = achievement;

    const achievements = await Achievement.findAll(filters);

    return successResponse(res, 'Achievements retrieved successfully', achievements, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get achievement by ID
 * GET /api/achievements/:achievementId
 */
exports.getAchievementById = async (req, res, next) => {
  try {
    const { achievementId } = req.params;

    const achievement = await Achievement.findById(achievementId);

    if (!achievement) {
      throw new NotFoundError('Achievement not found');
    }

    return successResponse(res, 'Achievement retrieved successfully', achievement, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get achievements by student
 * GET /api/achievements/student/:userId
 */
exports.getAchievementsByStudent = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { school_year, yearlevel } = req.query;

    const filters = {};
    if (school_year) filters.school_year = school_year;
    if (yearlevel) filters.yearlevel = yearlevel;

    const achievements = await Achievement.findByStudent(userId, filters);

    return successResponse(res, 'Student achievements retrieved successfully', achievements, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Calculate and update student achievement
 * POST /api/achievements/calculate
 */
exports.calculateAchievement = async (req, res, next) => {
  try {
    const { user_id, school_year, yearlevel, period_id, grading_period } = req.body;

    if (!user_id || !school_year || !yearlevel || !period_id || !grading_period) {
      throw new BadRequestError('All fields are required');
    }

    const achievement = await Achievement.calculateAndUpdate(
      user_id,
      school_year,
      yearlevel,
      period_id,
      grading_period
    );

    return successResponse(res, 'Achievement calculated successfully', achievement, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Bulk calculate achievements for all students
 * POST /api/achievements/calculate-bulk
 */
exports.bulkCalculateAchievements = async (req, res, next) => {
  try {
    const { school_year, yearlevel, period_id, grading_period } = req.body;

    if (!school_year || !yearlevel || !period_id || !grading_period) {
      throw new BadRequestError('All fields are required');
    }

    const achievements = await Achievement.bulkCalculate(
      school_year,
      yearlevel,
      period_id,
      grading_period
    );

    return successResponse(
      res,
      `${achievements.length} achievements calculated successfully`,
      achievements,
      200
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Get honor roll
 * GET /api/achievements/honor-roll
 */
exports.getHonorRoll = async (req, res, next) => {
  try {
    const { school_year, grading_period, yearlevel } = req.query;

    if (!school_year || !grading_period) {
      throw new BadRequestError('School year and grading period are required');
    }

    const honorRoll = await Achievement.getHonorRoll(school_year, grading_period, yearlevel);

    // Group by achievement level
    const grouped = {
      highest_honors: honorRoll.filter((a) => a.achievement === 'With Highest Honors'),
      high_honors: honorRoll.filter((a) => a.achievement === 'With High Honors'),
      honors: honorRoll.filter((a) => a.achievement === 'With Honors'),
    };

    return successResponse(
      res,
      'Honor roll retrieved successfully',
      {
        total: honorRoll.length,
        students: honorRoll,
        grouped,
      },
      200
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Get achievement statistics
 * GET /api/achievements/statistics
 */
exports.getAchievementStatistics = async (req, res, next) => {
  try {
    const { school_year, grading_period, yearlevel } = req.query;

    if (!school_year || !grading_period) {
      throw new BadRequestError('School year and grading period are required');
    }

    const statistics = await Achievement.getStatistics(school_year, grading_period, yearlevel);

    return successResponse(res, 'Achievement statistics retrieved successfully', statistics, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get top students
 * GET /api/achievements/top-students
 */
exports.getTopStudents = async (req, res, next) => {
  try {
    const { school_year, grading_period, yearlevel, limit } = req.query;

    if (!school_year || !grading_period) {
      throw new BadRequestError('School year and grading period are required');
    }

    const topLimit = limit ? parseInt(limit) : 10;

    const topStudents = await Achievement.getTopStudents(
      school_year,
      grading_period,
      topLimit,
      yearlevel
    );

    return successResponse(res, 'Top students retrieved successfully', topStudents, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get student's achievement history
 * GET /api/achievements/student/:userId/history
 */
exports.getStudentHistory = async (req, res, next) => {
  try {
    const { userId } = req.params;

    const history = await Achievement.getStudentHistory(userId);

    return successResponse(res, 'Student achievement history retrieved successfully', history, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Check if student qualifies for honors
 * GET /api/achievements/student/:userId/qualifies
 */
exports.checkQualifiesForHonors = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { school_year, grading_period } = req.query;

    if (!school_year || !grading_period) {
      throw new BadRequestError('School year and grading period are required');
    }

    const result = await Achievement.qualifiesForHonors(userId, school_year, grading_period);

    return successResponse(res, 'Honors qualification checked successfully', result, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Delete achievement
 * DELETE /api/achievements/:achievementId
 */
exports.deleteAchievement = async (req, res, next) => {
  try {
    const { achievementId } = req.params;

    await Achievement.delete(achievementId);

    return successResponse(res, 'Achievement deleted successfully', null, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get my achievements (for logged-in student)
 * GET /api/achievements/my-achievements
 */
exports.getMyAchievements = async (req, res, next) => {
  try {
    const { userId, role } = req.user;

    // Check if user is a student
    if (role !== ROLES.STUDENT) {
      throw new BadRequestError('This endpoint is only for students');
    }

    const achievements = await Achievement.findByStudent(userId);

    return successResponse(res, 'Your achievements retrieved successfully', achievements, 200);
  } catch (error) {
    next(error);
  }
};