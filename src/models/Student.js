const { pool } = require('../config/database');
const { NotFoundError, ConflictError, BadRequestError } = require('../utils/errorTypes');
const { isJHS, isSHS } = require('../utils/helpers');

class Student {
  /**
   * Find student by user_id
   */
  static async findById(userId) {
    try {
      const [rows] = await pool.query(
        `SELECT s.*, sec.section_name, st.strand_name
         FROM student_info s
         LEFT JOIN section_info sec ON s.section_id = sec.section_id
         LEFT JOIN shs_strands st ON s.strand = st.strand_code
         WHERE s.user_id = ?`,
        [userId]
      );
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get all students with optional filters
   */
  static async findAll(filters = {}) {
    try {
      let query = `
        SELECT s.*, sec.section_name, st.strand_name
        FROM student_info s
        LEFT JOIN section_info sec ON s.section_id = sec.section_id
        LEFT JOIN shs_strands st ON s.strand = st.strand_code
        WHERE 1=1
      `;
      const params = [];

      // Apply filters
      if (filters.yearlevel) {
        query += ' AND s.yearlevel = ?';
        params.push(filters.yearlevel);
      }

      if (filters.section_id) {
        query += ' AND s.section_id = ?';
        params.push(filters.section_id);
      }

      if (filters.strand) {
        query += ' AND s.strand = ?';
        params.push(filters.strand);
      }

      if (filters.status_enroll) {
        query += ' AND s.status_enroll = ?';
        params.push(filters.status_enroll);
      }

      if (filters.gender) {
        query += ' AND s.gender = ?';
        params.push(filters.gender);
      }

      // Order by name
      query += ' ORDER BY s.lname, s.fname';

      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get students by year level
   */
  static async findByYearLevel(yearLevel) {
    try {
      const [rows] = await pool.query(
        `SELECT s.*, sec.section_name, st.strand_name
         FROM student_info s
         LEFT JOIN section_info sec ON s.section_id = sec.section_id
         LEFT JOIN shs_strands st ON s.strand = st.strand_code
         WHERE s.yearlevel = ?
         ORDER BY s.lname, s.fname`,
        [yearLevel]
      );
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get students by section
   */
  static async findBySection(sectionId) {
    try {
      const [rows] = await pool.query(
        `SELECT s.*, sec.section_name, st.strand_name
         FROM student_info s
         LEFT JOIN section_info sec ON s.section_id = sec.section_id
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
   * Get students by strand (SHS only)
   */
  static async findByStrand(strand) {
    try {
      const [rows] = await pool.query(
        `SELECT s.*, sec.section_name, st.strand_name
         FROM student_info s
         LEFT JOIN section_info sec ON s.section_id = sec.section_id
         LEFT JOIN shs_strands st ON s.strand = st.strand_code
         WHERE s.strand = ?
         ORDER BY s.lname, s.fname`,
        [strand]
      );
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Create new student
   */
  static async create(studentData) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const {
        user_id,
        fname,
        lname,
        mname,
        email,
        gender,
        date_of_birth,
        yearlevel,
        section_id,
        strand,
        position = 'n/a',
        status_enroll = 'Enrolled',
      } = studentData;

      // Validate strand based on year level
      if (isJHS(yearlevel)) {
        // JHS students should NOT have a strand
        if (strand && strand !== 'N/A') {
          throw new BadRequestError('JHS students (Grades 7-10) cannot have a strand');
        }
      } else if (isSHS(yearlevel)) {
        // SHS students MUST have a strand
        if (!strand || strand === 'N/A') {
          throw new BadRequestError('SHS students (Grades 11-12) must have a strand');
        }
      }

      // Check if student already exists
      const existing = await this.findById(user_id);
      if (existing) {
        throw new ConflictError('Student ID already exists');
      }

      // Insert student info
      await connection.query(
        `INSERT INTO student_info 
         (user_id, fname, lname, mname, email, gender, date_of_birth, yearlevel, 
          section_id, strand, position, status_enroll)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          user_id,
          fname,
          lname,
          mname || null,
          email,
          gender,
          date_of_birth || null,
          yearlevel,
          section_id || null,
          isJHS(yearlevel) ? null : strand,
          position,
          status_enroll,
        ]
      );

      // Update section count if section is assigned
      if (section_id) {
        await connection.query(
          'UPDATE section_info SET current_count = current_count + 1 WHERE section_id = ?',
          [section_id]
        );
      }

      await connection.commit();

      // Return created student
      return await this.findById(user_id);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  /**
   * Update student
   */
  static async update(userId, updateData) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Check if student exists
      const student = await this.findById(userId);
      if (!student) {
        throw new NotFoundError('Student not found');
      }

      // Validate strand if yearlevel is being updated
      const newYearLevel = updateData.yearlevel || student.yearlevel;
      const newStrand = updateData.strand !== undefined ? updateData.strand : student.strand;

      if (isJHS(newYearLevel)) {
        if (newStrand && newStrand !== 'N/A') {
          throw new BadRequestError('JHS students cannot have a strand');
        }
        updateData.strand = null;
      } else if (isSHS(newYearLevel)) {
        if (!newStrand || newStrand === 'N/A') {
          throw new BadRequestError('SHS students must have a strand');
        }
      }

      // Handle section change
      if (updateData.section_id !== undefined && updateData.section_id !== student.section_id) {
        // Decrease count in old section
        if (student.section_id) {
          await connection.query(
            'UPDATE section_info SET current_count = current_count - 1 WHERE section_id = ?',
            [student.section_id]
          );
        }

        // Increase count in new section
        if (updateData.section_id) {
          await connection.query(
            'UPDATE section_info SET current_count = current_count + 1 WHERE section_id = ?',
            [updateData.section_id]
          );
        }
      }

      // Build update query
      const allowedFields = [
        'fname',
        'lname',
        'mname',
        'email',
        'gender',
        'date_of_birth',
        'yearlevel',
        'section_id',
        'strand',
        'position',
        'status_enroll',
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
        await connection.commit();
        return student;
      }

      params.push(userId);

      // Execute update
      await connection.query(
        `UPDATE student_info SET ${updates.join(', ')} WHERE user_id = ?`,
        params
      );

      await connection.commit();

      // Return updated student
      return await this.findById(userId);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  /**
   * Delete student
   */
  static async delete(userId) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const student = await this.findById(userId);
      if (!student) {
        throw new NotFoundError('Student not found');
      }

      // Decrease section count if student was in a section
      if (student.section_id) {
        await connection.query(
          'UPDATE section_info SET current_count = current_count - 1 WHERE section_id = ?',
          [student.section_id]
        );
      }

      // Delete student (cascade will handle related records)
      await connection.query('DELETE FROM student_info WHERE user_id = ?', [userId]);

      await connection.commit();
      return true;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  /**
   * Assign student to section
   */
  static async assignToSection(userId, sectionId) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const student = await this.findById(userId);
      if (!student) {
        throw new NotFoundError('Student not found');
      }

      // Remove from old section if exists
      if (student.section_id) {
        await connection.query(
          'UPDATE section_info SET current_count = current_count - 1 WHERE section_id = ?',
          [student.section_id]
        );
      }

      // Assign to new section
      await connection.query(
        'UPDATE student_info SET section_id = ? WHERE user_id = ?',
        [sectionId, userId]
      );

      // Increase new section count
      await connection.query(
        'UPDATE section_info SET current_count = current_count + 1 WHERE section_id = ?',
        [sectionId]
      );

      await connection.commit();
      return await this.findById(userId);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  /**
   * Remove student from section
   */
  static async removeFromSection(userId) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const student = await this.findById(userId);
      if (!student) {
        throw new NotFoundError('Student not found');
      }

      if (student.section_id) {
        // Decrease section count
        await connection.query(
          'UPDATE section_info SET current_count = current_count - 1 WHERE section_id = ?',
          [student.section_id]
        );

        // Remove section assignment
        await connection.query(
          'UPDATE student_info SET section_id = NULL WHERE user_id = ?',
          [userId]
        );
      }

      await connection.commit();
      return await this.findById(userId);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  /**
   * Get student count by year level
   */
  static async countByYearLevel(yearLevel) {
    try {
      const [rows] = await pool.query(
        'SELECT COUNT(*) as count FROM student_info WHERE yearlevel = ? AND status_enroll = ?',
        [yearLevel, 'Enrolled']
      );
      return rows[0].count;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get total student count
   */
  static async getTotalCount(filters = {}) {
    try {
      let query = 'SELECT COUNT(*) as count FROM student_info WHERE 1=1';
      const params = [];

      if (filters.yearlevel) {
        query += ' AND yearlevel = ?';
        params.push(filters.yearlevel);
      }

      if (filters.status_enroll) {
        query += ' AND status_enroll = ?';
        params.push(filters.status_enroll);
      }

      const [rows] = await pool.query(query, params);
      return rows[0].count;
    } catch (error) {
      throw error;
    }
  }
}

module.exports = Student;