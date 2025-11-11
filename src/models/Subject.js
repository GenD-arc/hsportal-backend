const { pool } = require('../config/database');
const { NotFoundError, ConflictError, BadRequestError } = require('../utils/errorTypes');

class Subject {
  /**
   * Find subject by code, year level, and school year
   */
  static async findById(subCode, yearLevel, schoolYear) {
    try {
      const [rows] = await pool.query(
        `SELECT s.*, t.fname as teacher_fname, t.lname as teacher_lname,
                CONCAT(t.fname, ' ', t.lname) as teacher_name
         FROM subject_info s
         LEFT JOIN teacher_info t ON s.teacher_id = t.user_id
         WHERE s.sub_code = ? AND s.yearlevel = ? AND s.school_year = ?`,
        [subCode, yearLevel, schoolYear]
      );
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Find subject by code only (latest or active school year)
   */
  static async findByCode(subCode) {
    try {
      const [rows] = await pool.query(
        `SELECT s.*, t.fname as teacher_fname, t.lname as teacher_lname,
                CONCAT(t.fname, ' ', t.lname) as teacher_name
         FROM subject_info s
         LEFT JOIN teacher_info t ON s.teacher_id = t.user_id
         WHERE s.sub_code = ?
         ORDER BY s.school_year DESC
         LIMIT 1`,
        [subCode]
      );
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get all subjects with optional filters
   */
  static async findAll(filters = {}) {
    try {
      let query = `
        SELECT s.*, t.fname as teacher_fname, t.lname as teacher_lname,
               CONCAT(t.fname, ' ', t.lname) as teacher_name
        FROM subject_info s
        LEFT JOIN teacher_info t ON s.teacher_id = t.user_id
        WHERE 1=1
      `;
      const params = [];

      // Apply filters
      if (filters.yearlevel) {
        query += ' AND s.yearlevel = ?';
        params.push(filters.yearlevel);
      }

      if (filters.school_year) {
        query += ' AND s.school_year = ?';
        params.push(filters.school_year);
      }

      if (filters.teacher_id) {
        query += ' AND s.teacher_id = ?';
        params.push(filters.teacher_id);
      }

      // Order by year level and subject name
      query += ' ORDER BY s.yearlevel, s.sub_name';

      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get subjects by year level
   */
  static async findByYearLevel(yearLevel, schoolYear = null) {
    try {
      let query = `
        SELECT s.*, t.fname as teacher_fname, t.lname as teacher_lname,
               CONCAT(t.fname, ' ', t.lname) as teacher_name
        FROM subject_info s
        LEFT JOIN teacher_info t ON s.teacher_id = t.user_id
        WHERE s.yearlevel = ?
      `;
      const params = [yearLevel];

      if (schoolYear) {
        query += ' AND s.school_year = ?';
        params.push(schoolYear);
      }

      query += ' ORDER BY s.sub_name';

      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get subjects by school year
   */
  static async findBySchoolYear(schoolYear) {
    try {
      const [rows] = await pool.query(
        `SELECT s.*, t.fname as teacher_fname, t.lname as teacher_lname,
                CONCAT(t.fname, ' ', t.lname) as teacher_name
         FROM subject_info s
         LEFT JOIN teacher_info t ON s.teacher_id = t.user_id
         WHERE s.school_year = ?
         ORDER BY s.yearlevel, s.sub_name`,
        [schoolYear]
      );
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get subjects by teacher
   */
  static async findByTeacher(teacherId, schoolYear = null) {
    try {
      let query = `
        SELECT s.*, t.fname as teacher_fname, t.lname as teacher_lname,
               CONCAT(t.fname, ' ', t.lname) as teacher_name
        FROM subject_info s
        LEFT JOIN teacher_info t ON s.teacher_id = t.user_id
        WHERE s.teacher_id = ?
      `;
      const params = [teacherId];

      if (schoolYear) {
        query += ' AND s.school_year = ?';
        params.push(schoolYear);
      }

      query += ' ORDER BY s.yearlevel, s.sub_name';

      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Create new subject
   */
  static async create(subjectData) {
    try {
      const {
        sub_code,
        sub_name,
        teacher_id,
        yearlevel,
        school_year,
        description,
        units = 1.0,
      } = subjectData;

      // Check if subject already exists
      const existing = await this.findById(sub_code, yearlevel, school_year);
      if (existing) {
        throw new ConflictError(
          `Subject ${sub_code} already exists for year level ${yearlevel} in ${school_year}`
        );
      }

      // Insert subject
      await pool.query(
        `INSERT INTO subject_info 
         (sub_code, sub_name, teacher_id, yearlevel, school_year, description, units)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          sub_code,
          sub_name,
          teacher_id || null,
          yearlevel,
          school_year,
          description || null,
          units,
        ]
      );

      // Return created subject
      return await this.findById(sub_code, yearlevel, school_year);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Update subject
   */
  static async update(subCode, yearLevel, schoolYear, updateData) {
    try {
      // Check if subject exists
      const subject = await this.findById(subCode, yearLevel, schoolYear);
      if (!subject) {
        throw new NotFoundError('Subject not found');
      }

      // Build update query
      const allowedFields = ['sub_name', 'teacher_id', 'description', 'units'];
      const updates = [];
      const params = [];

      for (const [key, value] of Object.entries(updateData)) {
        if (allowedFields.includes(key)) {
          updates.push(`${key} = ?`);
          params.push(value);
        }
      }

      if (updates.length === 0) {
        return subject;
      }

      params.push(subCode, yearLevel, schoolYear);

      // Execute update
      await pool.query(
        `UPDATE subject_info SET ${updates.join(', ')} 
         WHERE sub_code = ? AND yearlevel = ? AND school_year = ?`,
        params
      );

      // Return updated subject
      return await this.findById(subCode, yearLevel, schoolYear);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Delete subject
   */
  static async delete(subCode, yearLevel, schoolYear) {
    try {
      const subject = await this.findById(subCode, yearLevel, schoolYear);
      if (!subject) {
        throw new NotFoundError('Subject not found');
      }

      // Check if subject has assignments
      const [assignments] = await pool.query(
        'SELECT COUNT(*) as count FROM subject_section_assignments WHERE sub_code = ? AND yearlevel = ? AND school_year = ?',
        [subCode, yearLevel, schoolYear]
      );

      if (assignments[0].count > 0) {
        throw new BadRequestError(
          'Cannot delete subject with existing section assignments. Please remove assignments first.'
        );
      }

      // Check if subject has grades
      const [grades] = await pool.query(
        'SELECT COUNT(*) as count FROM grade_records WHERE sub_code = ? AND yearlevel = ? AND school_year = ?',
        [subCode, yearLevel, schoolYear]
      );

      if (grades[0].count > 0) {
        throw new BadRequestError(
          'Cannot delete subject with existing grade records.'
        );
      }

      // Delete subject
      await pool.query(
        'DELETE FROM subject_info WHERE sub_code = ? AND yearlevel = ? AND school_year = ?',
        [subCode, yearLevel, schoolYear]
      );

      return true;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Assign teacher to subject
   */
  static async assignTeacher(subCode, yearLevel, schoolYear, teacherId) {
    try {
      const subject = await this.findById(subCode, yearLevel, schoolYear);
      if (!subject) {
        throw new NotFoundError('Subject not found');
      }

      await pool.query(
        'UPDATE subject_info SET teacher_id = ? WHERE sub_code = ? AND yearlevel = ? AND school_year = ?',
        [teacherId, subCode, yearLevel, schoolYear]
      );

      return await this.findById(subCode, yearLevel, schoolYear);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Remove teacher from subject
   */
  static async removeTeacher(subCode, yearLevel, schoolYear) {
    try {
      const subject = await this.findById(subCode, yearLevel, schoolYear);
      if (!subject) {
        throw new NotFoundError('Subject not found');
      }

      await pool.query(
        'UPDATE subject_info SET teacher_id = NULL WHERE sub_code = ? AND yearlevel = ? AND school_year = ?',
        [subCode, yearLevel, schoolYear]
      );

      return await this.findById(subCode, yearLevel, schoolYear);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get subject assignments (sections and teachers)
   */
  static async getAssignments(subCode, yearLevel, schoolYear) {
    try {
      const [rows] = await pool.query(
        `SELECT ssa.*, 
                sec.section_name, sec.yearlevel, sec.current_count,
                t.fname as teacher_fname, t.lname as teacher_lname,
                CONCAT(t.fname, ' ', t.lname) as teacher_name
         FROM subject_section_assignments ssa
         JOIN section_info sec ON ssa.section_id = sec.section_id
         JOIN teacher_info t ON ssa.teacher_id = t.user_id
         WHERE ssa.sub_code = ? AND ssa.yearlevel = ? AND ssa.school_year = ?
         ORDER BY sec.section_name`,
        [subCode, yearLevel, schoolYear]
      );
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get subject with assignments
   */
  static async getSubjectWithAssignments(subCode, yearLevel, schoolYear) {
    try {
      const subject = await this.findById(subCode, yearLevel, schoolYear);
      if (!subject) {
        throw new NotFoundError('Subject not found');
      }

      const assignments = await this.getAssignments(subCode, yearLevel, schoolYear);

      return {
        ...subject,
        assignments,
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get subject count by year level
   */
  static async countByYearLevel(yearLevel, schoolYear = null) {
    try {
      let query = 'SELECT COUNT(*) as count FROM subject_info WHERE yearlevel = ?';
      const params = [yearLevel];

      if (schoolYear) {
        query += ' AND school_year = ?';
        params.push(schoolYear);
      }

      const [rows] = await pool.query(query, params);
      return rows[0].count;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get total subject count
   */
  static async getTotalCount(filters = {}) {
    try {
      let query = 'SELECT COUNT(*) as count FROM subject_info WHERE 1=1';
      const params = [];

      if (filters.yearlevel) {
        query += ' AND yearlevel = ?';
        params.push(filters.yearlevel);
      }

      if (filters.school_year) {
        query += ' AND school_year = ?';
        params.push(filters.school_year);
      }

      const [rows] = await pool.query(query, params);
      return rows[0].count;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get subjects without teacher
   */
  static async findWithoutTeacher(schoolYear = null) {
    try {
      let query = `
        SELECT * FROM subject_info 
        WHERE teacher_id IS NULL
      `;
      const params = [];

      if (schoolYear) {
        query += ' AND school_year = ?';
        params.push(schoolYear);
      }

      query += ' ORDER BY yearlevel, sub_name';

      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      throw error;
    }
  }
}

module.exports = Subject;