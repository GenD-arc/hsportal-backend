const { pool } = require('../config/database');
const { NotFoundError, ConflictError, BadRequestError } = require('../utils/errorTypes');

class SchoolYear {
  /**
   * Find school year by year string (e.g., "2024-2025")
   */
  static async findById(schoolYear) {
    try {
      const [rows] = await pool.query('SELECT * FROM school_years WHERE school_year = ?', [
        schoolYear,
      ]);
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get all school years
   */
  static async findAll(filters = {}) {
    try {
      let query = 'SELECT * FROM school_years WHERE 1=1';
      const params = [];

      // Apply filters
      if (filters.is_active !== undefined) {
        query += ' AND is_active = ?';
        params.push(filters.is_active);
      }

      // Order by start date descending (newest first)
      query += ' ORDER BY start_date DESC';

      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get active school year
   */
  static async getActive() {
    try {
      const [rows] = await pool.query('SELECT * FROM school_years WHERE is_active = 1 LIMIT 1');
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Create new school year
   */
  static async create(schoolYearData) {
    try {
      const { school_year, start_date, end_date, is_active = 0 } = schoolYearData;

      // Validate school year format (YYYY-YYYY)
      const yearRegex = /^\d{4}-\d{4}$/;
      if (!yearRegex.test(school_year)) {
        throw new BadRequestError('Invalid school year format. Use YYYY-YYYY (e.g., 2024-2025)');
      }

      // Validate that second year is exactly one year after first year
      const [startYear, endYear] = school_year.split('-').map(Number);
      if (endYear !== startYear + 1) {
        throw new BadRequestError('School year must be consecutive years (e.g., 2024-2025)');
      }

      // Check if school year already exists
      const existing = await this.findById(school_year);
      if (existing) {
        throw new ConflictError(`School year ${school_year} already exists`);
      }

      // Validate dates
      const startDateObj = new Date(start_date);
      const endDateObj = new Date(end_date);

      if (endDateObj <= startDateObj) {
        throw new BadRequestError('End date must be after start date');
      }

      // If setting as active, deactivate all other school years
      if (is_active) {
        await pool.query('UPDATE school_years SET is_active = 0');
      }

      // Insert school year
      await pool.query(
        'INSERT INTO school_years (school_year, start_date, end_date, is_active) VALUES (?, ?, ?, ?)',
        [school_year, start_date, end_date, is_active]
      );

      // Return created school year
      return await this.findById(school_year);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Update school year
   */
  static async update(schoolYear, updateData) {
    try {
      // Check if school year exists
      const sy = await this.findById(schoolYear);
      if (!sy) {
        throw new NotFoundError('School year not found');
      }

      // Build update query
      const allowedFields = ['start_date', 'end_date', 'is_active'];
      const updates = [];
      const params = [];

      for (const [key, value] of Object.entries(updateData)) {
        if (allowedFields.includes(key)) {
          updates.push(`${key} = ?`);
          params.push(value);
        }
      }

      if (updates.length === 0) {
        return sy;
      }

      // Validate dates if both are being updated
      if (updateData.start_date && updateData.end_date) {
        const startDateObj = new Date(updateData.start_date);
        const endDateObj = new Date(updateData.end_date);

        if (endDateObj <= startDateObj) {
          throw new BadRequestError('End date must be after start date');
        }
      }

      // If setting as active, deactivate all other school years
      if (updateData.is_active === 1 || updateData.is_active === true) {
        await pool.query('UPDATE school_years SET is_active = 0');
      }

      params.push(schoolYear);

      // Execute update
      await pool.query(`UPDATE school_years SET ${updates.join(', ')} WHERE school_year = ?`, params);

      // Return updated school year
      return await this.findById(schoolYear);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Delete school year
   */
  static async delete(schoolYear) {
    try {
      const sy = await this.findById(schoolYear);
      if (!sy) {
        throw new NotFoundError('School year not found');
      }

      // Check if school year is active
      if (sy.is_active) {
        throw new BadRequestError('Cannot delete active school year');
      }

      // Check if school year has sections
      const [sections] = await pool.query(
        'SELECT COUNT(*) as count FROM section_info WHERE school_year = ?',
        [schoolYear]
      );

      if (sections[0].count > 0) {
        throw new BadRequestError(
          'Cannot delete school year with existing sections. Please remove sections first.'
        );
      }

      // Check if school year has subjects
      const [subjects] = await pool.query(
        'SELECT COUNT(*) as count FROM subject_info WHERE school_year = ?',
        [schoolYear]
      );

      if (subjects[0].count > 0) {
        throw new BadRequestError(
          'Cannot delete school year with existing subjects. Please remove subjects first.'
        );
      }

      // Delete school year
      await pool.query('DELETE FROM school_years WHERE school_year = ?', [schoolYear]);

      return true;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Set active school year
   */
  static async setActive(schoolYear) {
    try {
      const sy = await this.findById(schoolYear);
      if (!sy) {
        throw new NotFoundError('School year not found');
      }

      // Deactivate all school years
      await pool.query('UPDATE school_years SET is_active = 0');

      // Activate the specified school year
      await pool.query('UPDATE school_years SET is_active = 1 WHERE school_year = ?', [schoolYear]);

      return await this.findById(schoolYear);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get total count
   */
  static async getTotalCount() {
    try {
      const [rows] = await pool.query('SELECT COUNT(*) as count FROM school_years');
      return rows[0].count;
    } catch (error) {
      throw error;
    }
  }
}

module.exports = SchoolYear;