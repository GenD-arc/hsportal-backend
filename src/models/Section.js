const { pool } = require('../config/database');
const { NotFoundError, ConflictError, BadRequestError } = require('../utils/errorTypes');

class Section {
  /**
   * Find section by ID
   */
  static async findById(sectionId) {
    try {
      const [rows] = await pool.query(
        `SELECT s.*, t.fname as adviser_fname, t.lname as adviser_lname,
                CONCAT(t.fname, ' ', t.lname) as adviser_name
         FROM section_info s
         LEFT JOIN teacher_info t ON s.adviser_id = t.user_id
         WHERE s.section_id = ?`,
        [sectionId]
      );
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get all sections with optional filters
   */
  static async findAll(filters = {}) {
    try {
      let query = `
        SELECT s.*, t.fname as adviser_fname, t.lname as adviser_lname,
               CONCAT(t.fname, ' ', t.lname) as adviser_name
        FROM section_info s
        LEFT JOIN teacher_info t ON s.adviser_id = t.user_id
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

      if (filters.adviser_id) {
        query += ' AND s.adviser_id = ?';
        params.push(filters.adviser_id);
      }

      // Order by year level and section name
      query += ' ORDER BY s.yearlevel, s.section_name';

      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get sections by year level
   */
  static async findByYearLevel(yearLevel, schoolYear = null) {
    try {
      let query = `
        SELECT s.*, t.fname as adviser_fname, t.lname as adviser_lname,
               CONCAT(t.fname, ' ', t.lname) as adviser_name
        FROM section_info s
        LEFT JOIN teacher_info t ON s.adviser_id = t.user_id
        WHERE s.yearlevel = ?
      `;
      const params = [yearLevel];

      if (schoolYear) {
        query += ' AND s.school_year = ?';
        params.push(schoolYear);
      }

      query += ' ORDER BY s.section_name';

      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get sections by school year
   */
  static async findBySchoolYear(schoolYear) {
    try {
      const [rows] = await pool.query(
        `SELECT s.*, t.fname as adviser_fname, t.lname as adviser_lname,
                CONCAT(t.fname, ' ', t.lname) as adviser_name
         FROM section_info s
         LEFT JOIN teacher_info t ON s.adviser_id = t.user_id
         WHERE s.school_year = ?
         ORDER BY s.yearlevel, s.section_name`,
        [schoolYear]
      );
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get sections by adviser
   */
  static async findByAdviser(adviserId) {
    try {
      const [rows] = await pool.query(
        `SELECT s.*, t.fname as adviser_fname, t.lname as adviser_lname,
                CONCAT(t.fname, ' ', t.lname) as adviser_name
         FROM section_info s
         LEFT JOIN teacher_info t ON s.adviser_id = t.user_id
         WHERE s.adviser_id = ?
         ORDER BY s.yearlevel, s.section_name`,
        [adviserId]
      );
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Create new section
   */
  static async create(sectionData) {
    try {
      const {
        section_name,
        yearlevel,
        school_year,
        adviser_id,
        max_capacity = 50,
        current_count = 0,
      } = sectionData;

      // Check if section already exists
      const [existing] = await pool.query(
        'SELECT section_id FROM section_info WHERE section_name = ? AND yearlevel = ? AND school_year = ?',
        [section_name, yearlevel, school_year]
      );

      if (existing.length > 0) {
        throw new ConflictError(
          `Section ${section_name} already exists for year level ${yearlevel} in ${school_year}`
        );
      }

      // Insert section
      const [result] = await pool.query(
        `INSERT INTO section_info 
         (section_name, yearlevel, school_year, adviser_id, max_capacity, current_count)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [section_name, yearlevel, school_year, adviser_id || null, max_capacity, current_count]
      );

      // Return created section
      return await this.findById(result.insertId);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Update section
   */
  static async update(sectionId, updateData) {
    try {
      // Check if section exists
      const section = await this.findById(sectionId);
      if (!section) {
        throw new NotFoundError('Section not found');
      }

      // Build update query
      const allowedFields = [
        'section_name',
        'yearlevel',
        'school_year',
        'adviser_id',
        'max_capacity',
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
        return section;
      }

      // Check if new capacity is valid
      if (updateData.max_capacity && updateData.max_capacity < section.current_count) {
        throw new BadRequestError(
          `Cannot set capacity to ${updateData.max_capacity}. Current student count is ${section.current_count}`
        );
      }

      params.push(sectionId);

      // Execute update
      await pool.query(`UPDATE section_info SET ${updates.join(', ')} WHERE section_id = ?`, params);

      // Return updated section
      return await this.findById(sectionId);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Delete section
   */
  static async delete(sectionId) {
    try {
      const section = await this.findById(sectionId);
      if (!section) {
        throw new NotFoundError('Section not found');
      }

      // Check if section has students
      if (section.current_count > 0) {
        throw new BadRequestError(
          `Cannot delete section with ${section.current_count} students. Please reassign students first.`
        );
      }

      // Delete section
      await pool.query('DELETE FROM section_info WHERE section_id = ?', [sectionId]);

      return true;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Assign adviser to section
   */
  static async assignAdviser(sectionId, adviserId) {
    try {
      const section = await this.findById(sectionId);
      if (!section) {
        throw new NotFoundError('Section not found');
      }

      await pool.query('UPDATE section_info SET adviser_id = ? WHERE section_id = ?', [
        adviserId,
        sectionId,
      ]);

      return await this.findById(sectionId);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Remove adviser from section
   */
  static async removeAdviser(sectionId) {
    try {
      const section = await this.findById(sectionId);
      if (!section) {
        throw new NotFoundError('Section not found');
      }

      await pool.query('UPDATE section_info SET adviser_id = NULL WHERE section_id = ?', [
        sectionId,
      ]);

      return await this.findById(sectionId);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get section students
   */
  static async getStudents(sectionId) {
    try {
      const [rows] = await pool.query(
        `SELECT s.*, st.strand_name
         FROM student_info s
         LEFT JOIN shs_strands st ON s.strand = st.strand_code
         WHERE s.section_id = ?
         ORDER BY s.lname, s.fname`,
        [sectionId]
      );
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get section with student list
   */
  static async getSectionWithStudents(sectionId) {
    try {
      const section = await this.findById(sectionId);
      if (!section) {
        throw new NotFoundError('Section not found');
      }

      const students = await this.getStudents(sectionId);

      return {
        ...section,
        students,
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Check if section is full
   */
  static async isFull(sectionId) {
    try {
      const section = await this.findById(sectionId);
      if (!section) {
        throw new NotFoundError('Section not found');
      }

      return section.current_count >= section.max_capacity;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get available capacity
   */
  static async getAvailableCapacity(sectionId) {
    try {
      const section = await this.findById(sectionId);
      if (!section) {
        throw new NotFoundError('Section not found');
      }

      return section.max_capacity - section.current_count;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get section count by year level
   */
  static async countByYearLevel(yearLevel, schoolYear = null) {
    try {
      let query = 'SELECT COUNT(*) as count FROM section_info WHERE yearlevel = ?';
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
   * Get total section count
   */
  static async getTotalCount(filters = {}) {
    try {
      let query = 'SELECT COUNT(*) as count FROM section_info WHERE 1=1';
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
   * Get sections without adviser
   */
  static async findWithoutAdviser(schoolYear = null) {
    try {
      let query = `
        SELECT * FROM section_info 
        WHERE adviser_id IS NULL
      `;
      const params = [];

      if (schoolYear) {
        query += ' AND school_year = ?';
        params.push(schoolYear);
      }

      query += ' ORDER BY yearlevel, section_name';

      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      throw error;
    }
  }
}

module.exports = Section;