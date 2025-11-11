const { pool } = require('../config/database');
const { NotFoundError, ConflictError, BadRequestError } = require('../utils/errorTypes');
const Grade = require('./Grade');
const GradeCalculationService = require('../services/gradeCalculationService');

class Achievement {
  /**
   * Find achievement by ID
   */
  static async findById(achievementId) {
    try {
      const [rows] = await pool.query(
        `SELECT a.*, 
                s.fname as student_fname, s.lname as student_lname,
                CONCAT(s.fname, ' ', s.lname) as student_name,
                gp.grading_period as period_name
         FROM student_achievements a
         JOIN student_info s ON a.user_id = s.user_id
         LEFT JOIN grading_periods gp ON a.period_id = gp.period_id
         WHERE a.achievement_id = ?`,
        [achievementId]
      );
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get all achievements with optional filters
   */
  static async findAll(filters = {}) {
    try {
      let query = `
        SELECT a.*, 
               s.fname as student_fname, s.lname as student_lname,
               CONCAT(s.fname, ' ', s.lname) as student_name,
               gp.grading_period as period_name
        FROM student_achievements a
        JOIN student_info s ON a.user_id = s.user_id
        LEFT JOIN grading_periods gp ON a.period_id = gp.period_id
        WHERE 1=1
      `;
      const params = [];

      // Apply filters
      if (filters.user_id) {
        query += ' AND a.user_id = ?';
        params.push(filters.user_id);
      }

      if (filters.school_year) {
        query += ' AND a.school_year = ?';
        params.push(filters.school_year);
      }

      if (filters.yearlevel) {
        query += ' AND a.yearlevel = ?';
        params.push(filters.yearlevel);
      }

      if (filters.period_id) {
        query += ' AND a.period_id = ?';
        params.push(filters.period_id);
      }

      if (filters.grading_period) {
        query += ' AND a.grading_period = ?';
        params.push(filters.grading_period);
      }

      if (filters.achievement) {
        query += ' AND a.achievement = ?';
        params.push(filters.achievement);
      }

      // Order by school year, period, average descending
      query += ' ORDER BY a.school_year DESC, a.period_id, a.average DESC';

      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get achievements by student
   */
  static async findByStudent(userId, filters = {}) {
    try {
      let query = `
        SELECT a.*, 
               gp.grading_period as period_name
        FROM student_achievements a
        LEFT JOIN grading_periods gp ON a.period_id = gp.period_id
        WHERE a.user_id = ?
      `;
      const params = [userId];

      if (filters.school_year) {
        query += ' AND a.school_year = ?';
        params.push(filters.school_year);
      }

      if (filters.yearlevel) {
        query += ' AND a.yearlevel = ?';
        params.push(filters.yearlevel);
      }

      query += ' ORDER BY a.school_year DESC, a.period_id';

      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get achievements by honor level
   */
  static async findByAchievement(achievement, schoolYear, gradingPeriod) {
    try {
      let query = `
        SELECT a.*, 
               s.fname as student_fname, s.lname as student_lname,
               CONCAT(s.fname, ' ', s.lname) as student_name,
               s.section_name, s.yearlevel
        FROM student_achievements a
        JOIN student_info s ON a.user_id = s.user_id
        WHERE a.achievement = ?
      `;
      const params = [achievement];

      if (schoolYear) {
        query += ' AND a.school_year = ?';
        params.push(schoolYear);
      }

      if (gradingPeriod) {
        query += ' AND a.grading_period = ?';
        params.push(gradingPeriod);
      }

      query += ' ORDER BY s.yearlevel, s.lname, s.fname';

      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Find or create achievement record
   */
  static async findOrCreate(userId, schoolYear, yearlevel, periodId, gradingPeriod) {
    try {
      // Check if exists
      const [existing] = await pool.query(
        `SELECT achievement_id FROM student_achievements 
         WHERE user_id = ? AND school_year = ? AND yearlevel = ? AND grading_period = ?`,
        [userId, schoolYear, yearlevel, gradingPeriod]
      );

      if (existing.length > 0) {
        return await this.findById(existing[0].achievement_id);
      }

      // Create new achievement record
      const [result] = await pool.query(
        `INSERT INTO student_achievements 
         (user_id, school_year, yearlevel, period_id, grading_period, 
          average, achievement, total_subjects, graded_subjects)
         VALUES (?, ?, ?, ?, ?, NULL, '----', 0, 0)`,
        [userId, schoolYear, yearlevel, periodId, gradingPeriod]
      );

      return await this.findById(result.insertId);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Calculate and update student achievement
   */
  static async calculateAndUpdate(userId, schoolYear, yearlevel, periodId, gradingPeriod) {
    try {
      // Get student's average for the period
      const avgResult = await Grade.getStudentAverage(userId, periodId, schoolYear);

      // Determine achievement
      const achievement = GradeCalculationService.determineAchievement(avgResult.average);

      // Get total subjects for the year level
      const [subjects] = await pool.query(
        'SELECT COUNT(*) as count FROM subject_info WHERE yearlevel = ? AND school_year = ?',
        [yearlevel, schoolYear]
      );

      const totalSubjects = subjects[0].count;
      const gradedSubjects = avgResult.subject_count;

      // Find or create achievement record
      const existingAchievement = await this.findOrCreate(
        userId,
        schoolYear,
        yearlevel,
        periodId,
        gradingPeriod
      );

      // Update achievement
      await pool.query(
        `UPDATE student_achievements 
         SET average = ?, achievement = ?, total_subjects = ?, graded_subjects = ?,
             updated_at = CURRENT_TIMESTAMP
         WHERE achievement_id = ?`,
        [
          avgResult.average,
          achievement,
          totalSubjects,
          gradedSubjects,
          existingAchievement.achievement_id,
        ]
      );

      return await this.findById(existingAchievement.achievement_id);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Bulk calculate achievements for all students in a period
   */
  static async bulkCalculate(schoolYear, yearlevel, periodId, gradingPeriod) {
    try {
      // Get all enrolled students in the year level
      const [students] = await pool.query(
        'SELECT user_id FROM student_info WHERE yearlevel = ? AND status_enroll = ?',
        [yearlevel, 'Enrolled']
      );

      const updatedAchievements = [];

      for (const student of students) {
        const achievement = await this.calculateAndUpdate(
          student.user_id,
          schoolYear,
          yearlevel,
          periodId,
          gradingPeriod
        );
        updatedAchievements.push(achievement);
      }

      return updatedAchievements;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Delete achievement
   */
  static async delete(achievementId) {
    try {
      const achievement = await this.findById(achievementId);
      if (!achievement) {
        throw new NotFoundError('Achievement not found');
      }

      await pool.query('DELETE FROM student_achievements WHERE achievement_id = ?', [
        achievementId,
      ]);

      return true;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get honor roll (students with honors)
   */
  static async getHonorRoll(schoolYear, gradingPeriod, yearlevel = null) {
    try {
      let query = `
        SELECT a.*, 
               s.fname as student_fname, s.lname as student_lname,
               CONCAT(s.fname, ' ', s.lname) as student_name,
               s.section_name, s.yearlevel
        FROM student_achievements a
        JOIN student_info s ON a.user_id = s.user_id
        WHERE a.school_year = ? AND a.grading_period = ?
        AND a.achievement IN ('With Honors', 'With High Honors', 'With Highest Honors')
      `;
      const params = [schoolYear, gradingPeriod];

      if (yearlevel) {
        query += ' AND a.yearlevel = ?';
        params.push(yearlevel);
      }

      query += ' ORDER BY a.average DESC, s.lname, s.fname';

      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get achievement statistics
   */
  static async getStatistics(schoolYear, gradingPeriod, yearlevel = null) {
    try {
      let query = `
        SELECT 
          COUNT(*) as total_students,
          SUM(CASE WHEN achievement = 'With Highest Honors' THEN 1 ELSE 0 END) as highest_honors,
          SUM(CASE WHEN achievement = 'With High Honors' THEN 1 ELSE 0 END) as high_honors,
          SUM(CASE WHEN achievement = 'With Honors' THEN 1 ELSE 0 END) as honors,
          SUM(CASE WHEN achievement = 'Passed' THEN 1 ELSE 0 END) as passed,
          SUM(CASE WHEN achievement = 'Failed' THEN 1 ELSE 0 END) as failed,
          AVG(average) as overall_average
        FROM student_achievements
        WHERE school_year = ? AND grading_period = ?
      `;
      const params = [schoolYear, gradingPeriod];

      if (yearlevel) {
        query += ' AND yearlevel = ?';
        params.push(yearlevel);
      }

      const [rows] = await pool.query(query, params);
      return {
        ...rows[0],
        overall_average: rows[0].overall_average
          ? parseFloat(rows[0].overall_average.toFixed(2))
          : null,
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get top students by average
   */
  static async getTopStudents(schoolYear, gradingPeriod, limit = 10, yearlevel = null) {
    try {
      let query = `
        SELECT a.*, 
               s.fname as student_fname, s.lname as student_lname,
               CONCAT(s.fname, ' ', s.lname) as student_name,
               s.section_name, s.yearlevel
        FROM student_achievements a
        JOIN student_info s ON a.user_id = s.user_id
        WHERE a.school_year = ? AND a.grading_period = ?
        AND a.average IS NOT NULL
      `;
      const params = [schoolYear, gradingPeriod];

      if (yearlevel) {
        query += ' AND a.yearlevel = ?';
        params.push(yearlevel);
      }

      query += ' ORDER BY a.average DESC LIMIT ?';
      params.push(limit);

      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get student's achievement history
   */
  static async getStudentHistory(userId) {
    try {
      const [rows] = await pool.query(
        `SELECT a.*, gp.grading_period as period_name
         FROM student_achievements a
         LEFT JOIN grading_periods gp ON a.period_id = gp.period_id
         WHERE a.user_id = ?
         ORDER BY a.school_year DESC, a.period_id`,
        [userId]
      );
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Check if student qualifies for honors
   */
  static async qualifiesForHonors(userId, schoolYear, gradingPeriod) {
    try {
      const [rows] = await pool.query(
        `SELECT achievement, average FROM student_achievements 
         WHERE user_id = ? AND school_year = ? AND grading_period = ?`,
        [userId, schoolYear, gradingPeriod]
      );

      if (rows.length === 0) {
        return {
          qualifies: false,
          reason: 'No achievement record found',
        };
      }

      const achievement = rows[0];
      const qualifies = ['With Honors', 'With High Honors', 'With Highest Honors'].includes(
        achievement.achievement
      );

      return {
        qualifies,
        achievement: achievement.achievement,
        average: achievement.average,
      };
    } catch (error) {
      throw error;
    }
  }
}

module.exports = Achievement;