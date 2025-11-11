const { pool } = require('../config/database');
const { NotFoundError, ConflictError } = require('../utils/errorTypes');

class Teacher {
  /**
   * Find teacher by user_id
   */
  static async findById(userId) {
    try {
      const [rows] = await pool.query(
        'SELECT * FROM teacher_info WHERE user_id = ?',
        [userId]
      );
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get all teachers with optional filters
   */
  static async findAll(filters = {}) {
    try {
      let query = 'SELECT * FROM teacher_info WHERE 1=1';
      const params = [];

      // Apply filters
      if (filters.position) {
        query += ' AND position = ?';
        params.push(filters.position);
      }

      if (filters.employment_status) {
        query += ' AND employment_status = ?';
        params.push(filters.employment_status);
      }

      // Order by name
      query += ' ORDER BY lname, fname';

      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get teachers by position (Adviser/Teacher)
   */
  static async findByPosition(position) {
    try {
      const [rows] = await pool.query(
        'SELECT * FROM teacher_info WHERE position = ? ORDER BY lname, fname',
        [position]
      );
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get teacher's assigned subjects and sections
   */
  static async getAssignments(userId) {
    try {
      const [rows] = await pool.query(
        `SELECT ssa.*, s.sub_name, sec.section_name, sec.yearlevel
         FROM subject_section_assignments ssa
         JOIN subject_info s ON ssa.sub_code = s.sub_code
         JOIN section_info sec ON ssa.section_id = sec.section_id
         WHERE ssa.teacher_id = ?
         ORDER BY sec.yearlevel, s.sub_name, sec.section_name`,
        [userId]
      );
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get sections where teacher is adviser
   */
  static async getAdviseeSections(userId) {
    try {
      const [rows] = await pool.query(
        `SELECT * FROM section_info 
         WHERE adviser_id = ?
         ORDER BY yearlevel, section_name`,
        [userId]
      );
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Create new teacher
   */
  static async create(teacherData) {
    try {
      const {
        user_id,
        fname,
        lname,
        mname,
        email,
        position,
        qualification,
        hire_date,
        employment_status = 'Full-time',
      } = teacherData;

      // Check if teacher already exists
      const existing = await this.findById(user_id);
      if (existing) {
        throw new ConflictError('Teacher ID already exists');
      }

      // Insert teacher info
      await pool.query(
        `INSERT INTO teacher_info 
         (user_id, fname, lname, mname, email, position, qualification, hire_date, employment_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          user_id,
          fname,
          lname,
          mname || null,
          email,
          position,
          qualification || null,
          hire_date || null,
          employment_status,
        ]
      );

      // Return created teacher
      return await this.findById(user_id);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Update teacher
   */
  static async update(userId, updateData) {
    try {
      // Check if teacher exists
      const teacher = await this.findById(userId);
      if (!teacher) {
        throw new NotFoundError('Teacher not found');
      }

      // Build update query
      const allowedFields = [
        'fname',
        'lname',
        'mname',
        'email',
        'position',
        'qualification',
        'hire_date',
        'employment_status',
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
        return teacher;
      }

      params.push(userId);

      // Execute update
      await pool.query(
        `UPDATE teacher_info SET ${updates.join(', ')} WHERE user_id = ?`,
        params
      );

      // Return updated teacher
      return await this.findById(userId);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Delete teacher
   */
  static async delete(userId) {
    try {
      const teacher = await this.findById(userId);
      if (!teacher) {
        throw new NotFoundError('Teacher not found');
      }

      // Delete teacher (cascade will handle related records)
      await pool.query('DELETE FROM teacher_info WHERE user_id = ?', [userId]);

      return true;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get teacher count by position
   */
  static async countByPosition(position) {
    try {
      const [rows] = await pool.query(
        'SELECT COUNT(*) as count FROM teacher_info WHERE position = ? AND employment_status = ?',
        [position, 'Full-time']
      );
      return rows[0].count;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get total teacher count
   */
  static async getTotalCount(filters = {}) {
    try {
      let query = 'SELECT COUNT(*) as count FROM teacher_info WHERE 1=1';
      const params = [];

      if (filters.position) {
        query += ' AND position = ?';
        params.push(filters.position);
      }

      if (filters.employment_status) {
        query += ' AND employment_status = ?';
        params.push(filters.employment_status);
      }

      const [rows] = await pool.query(query, params);
      return rows[0].count;
    } catch (error) {
      throw error;
    }
  }
}

module.exports = Teacher;