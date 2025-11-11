const { pool } = require('../config/database');
const { NotFoundError, ConflictError, BadRequestError } = require('../utils/errorTypes');

class GradingPeriod {
  /**
   * Find grading period by ID
   */
  static async findById(periodId) {
    try {
      const [rows] = await pool.query('SELECT * FROM grading_periods WHERE period_id = ?', [
        periodId,
      ]);
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get all grading periods with optional filters
   */
  static async findAll(filters = {}) {
    try {
      let query = 'SELECT * FROM grading_periods WHERE 1=1';
      const params = [];

      // Apply filters
      if (filters.school_year) {
        query += ' AND school_year = ?';
        params.push(filters.school_year);
      }

      if (filters.yearlevel) {
        query += ' AND yearlevel = ?';
        params.push(filters.yearlevel);
      }

      if (filters.is_open !== undefined) {
        query += ' AND is_open = ?';
        params.push(filters.is_open);
      }

      if (filters.period_type) {
        query += ' AND period_type = ?';
        params.push(filters.period_type);
      }

      // Order by school year, year level, and sequence
      query += ' ORDER BY school_year DESC, yearlevel, period_sequence';

      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get grading periods by school year and year level
   */
  static async findBySchoolYearAndLevel(schoolYear, yearLevel) {
    try {
      const [rows] = await pool.query(
        'SELECT * FROM grading_periods WHERE school_year = ? AND yearlevel = ? ORDER BY period_sequence',
        [schoolYear, yearLevel]
      );
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get open grading periods
   */
  static async getOpen(filters = {}) {
    try {
      let query = 'SELECT * FROM grading_periods WHERE is_open = 1';
      const params = [];

      if (filters.school_year) {
        query += ' AND school_year = ?';
        params.push(filters.school_year);
      }

      if (filters.yearlevel) {
        query += ' AND yearlevel = ?';
        params.push(filters.yearlevel);
      }

      query += ' ORDER BY yearlevel, period_sequence';

      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get current grading period (based on dates)
   */
  static async getCurrent(yearLevel, schoolYear) {
    try {
      const today = new Date().toISOString().split('T')[0];

      const [rows] = await pool.query(
        `SELECT * FROM grading_periods 
         WHERE yearlevel = ? AND school_year = ?
         AND start_date <= ? AND end_date >= ?
         ORDER BY period_sequence
         LIMIT 1`,
        [yearLevel, schoolYear, today, today]
      );
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Create new grading period
   */
  static async create(periodData) {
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
        is_open = 0,
      } = periodData;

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

      // Check if grading period already exists
      const [existing] = await pool.query(
        'SELECT period_id FROM grading_periods WHERE school_year = ? AND yearlevel = ? AND grading_period = ?',
        [school_year, yearlevel, grading_period]
      );

      if (existing.length > 0) {
        throw new ConflictError(
          `Grading period ${grading_period} already exists for ${yearlevel} in ${school_year}`
        );
      }

      // Validate dates
      const startDateObj = new Date(start_date);
      const endDateObj = new Date(end_date);

      if (endDateObj <= startDateObj) {
        throw new BadRequestError('End date must be after start date');
      }

      // Validate grade input dates if provided
      if (grade_input_start && grade_input_end) {
        const gradeStartObj = new Date(grade_input_start);
        const gradeEndObj = new Date(grade_input_end);

        if (gradeEndObj <= gradeStartObj) {
          throw new BadRequestError('Grade input end date must be after start date');
        }

        // Grade input period should be within or after the grading period
        if (gradeStartObj < startDateObj) {
          throw new BadRequestError('Grade input start cannot be before period start date');
        }
      }

      // Validate period type matches year level
      const [yearLevelInfo] = await pool.query(
        'SELECT grading_system FROM year_levels WHERE yearlevel = ?',
        [yearlevel]
      );

      if (yearLevelInfo.length === 0) {
        throw new NotFoundError('Year level not found');
      }

      if (yearLevelInfo[0].grading_system !== period_type) {
        throw new BadRequestError(
          `Year level ${yearlevel} uses ${yearLevelInfo[0].grading_system} system, not ${period_type}`
        );
      }

      // Insert grading period
      const [result] = await pool.query(
        `INSERT INTO grading_periods 
         (school_year, yearlevel, grading_period, period_type, period_sequence, 
          start_date, end_date, grade_input_start, grade_input_end, is_open)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          school_year,
          yearlevel,
          grading_period,
          period_type,
          period_sequence,
          start_date,
          end_date,
          grade_input_start || null,
          grade_input_end || null,
          is_open,
        ]
      );

      // Return created grading period
      return await this.findById(result.insertId);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Update grading period
   */
  static async update(periodId, updateData) {
    try {
      // Check if grading period exists
      const period = await this.findById(periodId);
      if (!period) {
        throw new NotFoundError('Grading period not found');
      }

      // Build update query
      const allowedFields = [
        'grading_period',
        'start_date',
        'end_date',
        'grade_input_start',
        'grade_input_end',
        'is_open',
      ];
      const updates = [];
      const params = [];

      for (const [key, value] of Object.entries(updateData)) {
        if (allowedFields.includes(key)) {
          updates.push(`${key} = ?`);
          params.push(value);
        }
      }

      if (updates.length === 0) {
        return period;
      }

      // Validate dates if being updated
      if (updateData.start_date && updateData.end_date) {
        const startDateObj = new Date(updateData.start_date);
        const endDateObj = new Date(updateData.end_date);

        if (endDateObj <= startDateObj) {
          throw new BadRequestError('End date must be after start date');
        }
      }

      if (updateData.grade_input_start && updateData.grade_input_end) {
        const gradeStartObj = new Date(updateData.grade_input_start);
        const gradeEndObj = new Date(updateData.grade_input_end);

        if (gradeEndObj <= gradeStartObj) {
          throw new BadRequestError('Grade input end date must be after start date');
        }
      }

      params.push(periodId);

      // Execute update
      await pool.query(
        `UPDATE grading_periods SET ${updates.join(', ')} WHERE period_id = ?`,
        params
      );

      // Return updated grading period
      return await this.findById(periodId);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Delete grading period
   */
  static async delete(periodId) {
    try {
      const period = await this.findById(periodId);
      if (!period) {
        throw new NotFoundError('Grading period not found');
      }

      // Check if period has grades
      const [grades] = await pool.query(
        'SELECT COUNT(*) as count FROM grade_records WHERE period_id = ?',
        [periodId]
      );

      if (grades[0].count > 0) {
        throw new BadRequestError(
          'Cannot delete grading period with existing grade records.'
        );
      }

      // Delete grading period
      await pool.query('DELETE FROM grading_periods WHERE period_id = ?', [periodId]);

      return true;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Open grading period (allow grade input)
   */
  static async open(periodId) {
    try {
      const period = await this.findById(periodId);
      if (!period) {
        throw new NotFoundError('Grading period not found');
      }

      await pool.query('UPDATE grading_periods SET is_open = 1 WHERE period_id = ?', [periodId]);

      return await this.findById(periodId);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Close grading period (prevent grade input)
   */
  static async close(periodId) {
    try {
      const period = await this.findById(periodId);
      if (!period) {
        throw new NotFoundError('Grading period not found');
      }

      await pool.query('UPDATE grading_periods SET is_open = 0 WHERE period_id = ?', [periodId]);

      return await this.findById(periodId);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Check if grade input is allowed (within input window and period is open)
   */
  static async isGradeInputAllowed(periodId) {
    try {
      const period = await this.findById(periodId);
      if (!period) {
        throw new NotFoundError('Grading period not found');
      }

      // Check if period is open
      if (!period.is_open) {
        return {
          allowed: false,
          reason: 'Grading period is closed',
        };
      }

      // Check if within grade input window (if set)
      if (period.grade_input_start && period.grade_input_end) {
        const today = new Date();
        const inputStart = new Date(period.grade_input_start);
        const inputEnd = new Date(period.grade_input_end);

        if (today < inputStart) {
          return {
            allowed: false,
            reason: 'Grade input window has not started yet',
            starts_at: period.grade_input_start,
          };
        }

        if (today > inputEnd) {
          return {
            allowed: false,
            reason: 'Grade input window has ended',
            ended_at: period.grade_input_end,
          };
        }
      }

      return {
        allowed: true,
        reason: 'Grade input is allowed',
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get total count
   */
  static async getTotalCount(filters = {}) {
    try {
      let query = 'SELECT COUNT(*) as count FROM grading_periods WHERE 1=1';
      const params = [];

      if (filters.school_year) {
        query += ' AND school_year = ?';
        params.push(filters.school_year);
      }

      if (filters.yearlevel) {
        query += ' AND yearlevel = ?';
        params.push(filters.yearlevel);
      }

      const [rows] = await pool.query(query, params);
      return rows[0].count;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get grading period with statistics
   */
  static async getWithStats(periodId) {
    try {
      const period = await this.findById(periodId);
      if (!period) {
        throw new NotFoundError('Grading period not found');
      }

      // Get total students in this year level
      const [students] = await pool.query(
        'SELECT COUNT(*) as count FROM student_info WHERE yearlevel = ? AND status_enroll = ?',
        [period.yearlevel, 'Enrolled']
      );

      // Get total grade submissions for this period
      const [submissions] = await pool.query(
        'SELECT COUNT(*) as count FROM grade_submissions WHERE period_id = ?',
        [periodId]
      );

      // Get total grade records for this period
      const [grades] = await pool.query(
        'SELECT COUNT(*) as count FROM grade_records WHERE period_id = ?',
        [periodId]
      );

      return {
        ...period,
        stats: {
          total_students: students[0].count,
          total_submissions: submissions[0].count,
          total_grade_records: grades[0].count,
        },
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Bulk create grading periods for all year levels
   */
  static async bulkCreateForAllLevels(schoolYear, periods) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const createdPeriods = [];

      // Get all year levels
      const [yearLevels] = await connection.query('SELECT * FROM year_levels ORDER BY level_number');

      for (const yearLevel of yearLevels) {
        // Determine periods based on grading system
        const periodType = yearLevel.grading_system; // Quarter or Semester
        const numPeriods = periodType === 'Quarter' ? 4 : 2;

        for (let i = 1; i <= numPeriods; i++) {
          const periodName =
            periodType === 'Quarter' ? `${i}${this.getOrdinalSuffix(i)} Quarter` : `${i}${this.getOrdinalSuffix(i)} Semester`;

          // Check if period already exists
          const [existing] = await connection.query(
            'SELECT period_id FROM grading_periods WHERE school_year = ? AND yearlevel = ? AND grading_period = ?',
            [schoolYear, yearLevel.yearlevel, periodName]
          );

          if (existing.length === 0) {
            // Find period data from input
            const periodData = periods.find((p) => p.sequence === i && p.type === periodType);

            if (periodData) {
              // Insert grading period
              const [result] = await connection.query(
                `INSERT INTO grading_periods 
                 (school_year, yearlevel, grading_period, period_type, period_sequence, 
                  start_date, end_date, grade_input_start, grade_input_end, is_open)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                  schoolYear,
                  yearLevel.yearlevel,
                  periodName,
                  periodType,
                  i,
                  periodData.start_date,
                  periodData.end_date,
                  periodData.grade_input_start || null,
                  periodData.grade_input_end || null,
                  0,
                ]
              );

              createdPeriods.push(result.insertId);
            }
          }
        }
      }

      await connection.commit();

      // Return all created periods
      const periods_result = [];
      for (const id of createdPeriods) {
        periods_result.push(await this.findById(id));
      }

      return periods_result;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  /**
   * Helper: Get ordinal suffix (1st, 2nd, 3rd, 4th)
   */
  static getOrdinalSuffix(num) {
    const j = num % 10;
    const k = num % 100;
    if (j === 1 && k !== 11) return 'st';
    if (j === 2 && k !== 12) return 'nd';
    if (j === 3 && k !== 13) return 'rd';
    return 'th';
  }
}

module.exports = GradingPeriod;