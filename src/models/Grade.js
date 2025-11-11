const { pool } = require('../config/database');
const { NotFoundError, ConflictError, BadRequestError } = require('../utils/errorTypes');
const { PASSING_GRADE } = require('../config/constants');

class Grade {
  /**
   * Find grade by ID
   */
  static async findById(gradeId) {
    try {
      const [rows] = await pool.query(
        `SELECT g.*, 
                s.fname as student_fname, s.lname as student_lname,
                CONCAT(s.fname, ' ', s.lname) as student_name,
                sub.sub_name,
                sec.section_name,
                t.fname as teacher_fname, t.lname as teacher_lname,
                CONCAT(t.fname, ' ', t.lname) as teacher_name,
                gp.grading_period as period_name
         FROM grade_records g
         JOIN student_info s ON g.user_id = s.user_id
         JOIN subject_info sub ON g.sub_code = sub.sub_code 
           AND g.yearlevel = sub.yearlevel 
           AND g.school_year = sub.school_year
         LEFT JOIN section_info sec ON g.section_id = sec.section_id
         LEFT JOIN teacher_info t ON g.teacher_id = t.user_id
         JOIN grading_periods gp ON g.period_id = gp.period_id
         WHERE g.grade_id = ?`,
        [gradeId]
      );
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get all grades with optional filters
   */
  static async findAll(filters = {}) {
    try {
      let query = `
        SELECT g.*, 
               s.fname as student_fname, s.lname as student_lname,
               CONCAT(s.fname, ' ', s.lname) as student_name,
               sub.sub_name,
               sec.section_name,
               t.fname as teacher_fname, t.lname as teacher_lname,
               CONCAT(t.fname, ' ', t.lname) as teacher_name,
               gp.grading_period as period_name
        FROM grade_records g
        JOIN student_info s ON g.user_id = s.user_id
        JOIN subject_info sub ON g.sub_code = sub.sub_code 
          AND g.yearlevel = sub.yearlevel 
          AND g.school_year = sub.school_year
        LEFT JOIN section_info sec ON g.section_id = sec.section_id
        LEFT JOIN teacher_info t ON g.teacher_id = t.user_id
        JOIN grading_periods gp ON g.period_id = gp.period_id
        WHERE 1=1
      `;
      const params = [];

      // Apply filters
      if (filters.user_id) {
        query += ' AND g.user_id = ?';
        params.push(filters.user_id);
      }

      if (filters.sub_code) {
        query += ' AND g.sub_code = ?';
        params.push(filters.sub_code);
      }

      if (filters.teacher_id) {
        query += ' AND g.teacher_id = ?';
        params.push(filters.teacher_id);
      }

      if (filters.section_id) {
        query += ' AND g.section_id = ?';
        params.push(filters.section_id);
      }

      if (filters.yearlevel) {
        query += ' AND g.yearlevel = ?';
        params.push(filters.yearlevel);
      }

      if (filters.school_year) {
        query += ' AND g.school_year = ?';
        params.push(filters.school_year);
      }

      if (filters.period_id) {
        query += ' AND g.period_id = ?';
        params.push(filters.period_id);
      }

      if (filters.grading_period) {
        query += ' AND g.grading_period = ?';
        params.push(filters.grading_period);
      }

      // Order by student name and subject
      query += ' ORDER BY s.lname, s.fname, sub.sub_name';

      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get grades by student
   */
  static async findByStudent(userId, filters = {}) {
    try {
      let query = `
        SELECT g.*, 
               s.fname as student_fname, s.lname as student_lname,
               sub.sub_name,
               sec.section_name,
               t.fname as teacher_fname, t.lname as teacher_lname,
               CONCAT(t.fname, ' ', t.lname) as teacher_name,
               gp.grading_period as period_name
        FROM grade_records g
        JOIN student_info s ON g.user_id = s.user_id
        JOIN subject_info sub ON g.sub_code = sub.sub_code 
          AND g.yearlevel = sub.yearlevel 
          AND g.school_year = sub.school_year
        LEFT JOIN section_info sec ON g.section_id = sec.section_id
        LEFT JOIN teacher_info t ON g.teacher_id = t.user_id
        JOIN grading_periods gp ON g.period_id = gp.period_id
        WHERE g.user_id = ?
      `;
      const params = [userId];

      if (filters.school_year) {
        query += ' AND g.school_year = ?';
        params.push(filters.school_year);
      }

      if (filters.period_id) {
        query += ' AND g.period_id = ?';
        params.push(filters.period_id);
      }

      query += ' ORDER BY gp.period_sequence, sub.sub_name';

      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get grades by teacher
   */
  static async findByTeacher(teacherId, filters = {}) {
    try {
      let query = `
        SELECT g.*, 
               s.fname as student_fname, s.lname as student_lname,
               CONCAT(s.fname, ' ', s.lname) as student_name,
               sub.sub_name,
               sec.section_name,
               gp.grading_period as period_name
        FROM grade_records g
        JOIN student_info s ON g.user_id = s.user_id
        JOIN subject_info sub ON g.sub_code = sub.sub_code 
          AND g.yearlevel = sub.yearlevel 
          AND g.school_year = sub.school_year
        LEFT JOIN section_info sec ON g.section_id = sec.section_id
        JOIN grading_periods gp ON g.period_id = gp.period_id
        WHERE g.teacher_id = ?
      `;
      const params = [teacherId];

      if (filters.school_year) {
        query += ' AND g.school_year = ?';
        params.push(filters.school_year);
      }

      if (filters.period_id) {
        query += ' AND g.period_id = ?';
        params.push(filters.period_id);
      }

      if (filters.section_id) {
        query += ' AND g.section_id = ?';
        params.push(filters.section_id);
      }

      query += ' ORDER BY sec.section_name, s.lname, s.fname';

      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get grades by section and subject
   */
  static async findBySectionAndSubject(sectionId, subCode, periodId) {
    try {
      const [rows] = await pool.query(
        `SELECT g.*, 
                s.fname as student_fname, s.lname as student_lname,
                CONCAT(s.fname, ' ', s.lname) as student_name,
                sub.sub_name,
                sec.section_name,
                t.fname as teacher_fname, t.lname as teacher_lname,
                CONCAT(t.fname, ' ', t.lname) as teacher_name,
                gp.grading_period as period_name
         FROM grade_records g
         JOIN student_info s ON g.user_id = s.user_id
         JOIN subject_info sub ON g.sub_code = sub.sub_code 
           AND g.yearlevel = sub.yearlevel 
           AND g.school_year = sub.school_year
         LEFT JOIN section_info sec ON g.section_id = sec.section_id
         LEFT JOIN teacher_info t ON g.teacher_id = t.user_id
         JOIN grading_periods gp ON g.period_id = gp.period_id
         WHERE g.section_id = ? AND g.sub_code = ? AND g.period_id = ?
         ORDER BY s.lname, s.fname`,
        [sectionId, subCode, periodId]
      );
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Create new grade
   */
  static async create(gradeData) {
    try {
      const {
        user_id,
        sub_code,
        teacher_id,
        section_id,
        yearlevel,
        school_year,
        period_id,
        grading_period,
        final_grade,
        submission_id,
      } = gradeData;

      // Validate required fields
      if (
        !user_id ||
        !sub_code ||
        !yearlevel ||
        !school_year ||
        !period_id ||
        !grading_period
      ) {
        throw new BadRequestError('Required fields are missing');
      }

      // Validate final grade if provided
      if (final_grade !== null && final_grade !== undefined) {
        if (final_grade < 0 || final_grade > 100) {
          throw new BadRequestError('Grade must be between 0 and 100');
        }
      }

      // Calculate remarks
      const remarks = final_grade >= PASSING_GRADE ? 'Passed' : 'Failed';

      // Check if grade already exists
      const [existing] = await pool.query(
        `SELECT grade_id FROM grade_records 
         WHERE user_id = ? AND sub_code = ? AND period_id = ? AND school_year = ?`,
        [user_id, sub_code, period_id, school_year]
      );

      if (existing.length > 0) {
        throw new ConflictError('Grade already exists for this student, subject, and period');
      }

      // Insert grade
      const [result] = await pool.query(
        `INSERT INTO grade_records 
         (user_id, sub_code, teacher_id, section_id, yearlevel, school_year, 
          period_id, grading_period, final_grade, remarks, submission_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          user_id,
          sub_code,
          teacher_id || null,
          section_id || null,
          yearlevel,
          school_year,
          period_id,
          grading_period,
          final_grade,
          remarks,
          submission_id || null,
        ]
      );

      // Return created grade
      return await this.findById(result.insertId);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Update grade
   */
  static async update(gradeId, updateData) {
    try {
      // Check if grade exists
      const grade = await this.findById(gradeId);
      if (!grade) {
        throw new NotFoundError('Grade not found');
      }

      // Validate final grade if being updated
      if (updateData.final_grade !== undefined && updateData.final_grade !== null) {
        if (updateData.final_grade < 0 || updateData.final_grade > 100) {
          throw new BadRequestError('Grade must be between 0 and 100');
        }

        // Recalculate remarks
        updateData.remarks = updateData.final_grade >= PASSING_GRADE ? 'Passed' : 'Failed';
      }

      // Build update query
      const allowedFields = ['final_grade', 'remarks', 'teacher_id'];
      const updates = [];
      const params = [];

      for (const [key, value] of Object.entries(updateData)) {
        if (allowedFields.includes(key)) {
          updates.push(`${key} = ?`);
          params.push(value);
        }
      }

      if (updates.length === 0) {
        return grade;
      }

      params.push(gradeId);

      // Execute update
      await pool.query(
        `UPDATE grade_records SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP 
         WHERE grade_id = ?`,
        params
      );

      // Return updated grade
      return await this.findById(gradeId);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Delete grade
   */
  static async delete(gradeId) {
    try {
      const grade = await this.findById(gradeId);
      if (!grade) {
        throw new NotFoundError('Grade not found');
      }

      // Delete grade
      await pool.query('DELETE FROM grade_records WHERE grade_id = ?', [gradeId]);

      return true;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Bulk create grades for a section
   */
  static async bulkCreate(grades) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const createdGrades = [];

      for (const gradeData of grades) {
        const {
          user_id,
          sub_code,
          teacher_id,
          section_id,
          yearlevel,
          school_year,
          period_id,
          grading_period,
          final_grade,
          submission_id,
        } = gradeData;

        // Validate grade
        if (final_grade < 0 || final_grade > 100) {
          throw new BadRequestError(`Invalid grade ${final_grade} for student ${user_id}`);
        }

        // Calculate remarks
        const remarks = final_grade >= PASSING_GRADE ? 'Passed' : 'Failed';

        // Check if grade already exists
        const [existing] = await connection.query(
          `SELECT grade_id FROM grade_records 
           WHERE user_id = ? AND sub_code = ? AND period_id = ? AND school_year = ?`,
          [user_id, sub_code, period_id, school_year]
        );

        if (existing.length === 0) {
          // Insert grade
          const [result] = await connection.query(
            `INSERT INTO grade_records 
             (user_id, sub_code, teacher_id, section_id, yearlevel, school_year, 
              period_id, grading_period, final_grade, remarks, submission_id)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              user_id,
              sub_code,
              teacher_id,
              section_id,
              yearlevel,
              school_year,
              period_id,
              grading_period,
              final_grade,
              remarks,
              submission_id || null,
            ]
          );

          createdGrades.push(result.insertId);
        } else {
          // Update existing grade
          await connection.query(
            `UPDATE grade_records 
             SET final_grade = ?, remarks = ?, teacher_id = ?, updated_at = CURRENT_TIMESTAMP
             WHERE grade_id = ?`,
            [final_grade, remarks, teacher_id, existing[0].grade_id]
          );

          createdGrades.push(existing[0].grade_id);
        }
      }

      await connection.commit();

      // Return all grades
      const result = [];
      for (const id of createdGrades) {
        result.push(await this.findById(id));
      }

      return result;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  /**
   * Get student's average for a grading period
   */
  static async getStudentAverage(userId, periodId, schoolYear) {
    try {
      const [rows] = await pool.query(
        `SELECT AVG(final_grade) as average, COUNT(*) as subject_count
         FROM grade_records
         WHERE user_id = ? AND period_id = ? AND school_year = ?
         AND final_grade IS NOT NULL`,
        [userId, periodId, schoolYear]
      );

      return {
        average: rows[0].average ? parseFloat(rows[0].average.toFixed(2)) : null,
        subject_count: rows[0].subject_count,
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get section average for a subject
   */
  static async getSectionAverage(sectionId, subCode, periodId) {
    try {
      const [rows] = await pool.query(
        `SELECT AVG(final_grade) as average, COUNT(*) as student_count
         FROM grade_records
         WHERE section_id = ? AND sub_code = ? AND period_id = ?
         AND final_grade IS NOT NULL`,
        [sectionId, subCode, periodId]
      );

      return {
        average: rows[0].average ? parseFloat(rows[0].average.toFixed(2)) : null,
        student_count: rows[0].student_count,
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get passing/failing count for a section
   */
  static async getSectionPassFailCount(sectionId, subCode, periodId) {
    try {
      const [rows] = await pool.query(
        `SELECT 
           SUM(CASE WHEN remarks = 'Passed' THEN 1 ELSE 0 END) as passed,
           SUM(CASE WHEN remarks = 'Failed' THEN 1 ELSE 0 END) as failed,
           COUNT(*) as total
         FROM grade_records
         WHERE section_id = ? AND sub_code = ? AND period_id = ?
         AND final_grade IS NOT NULL`,
        [sectionId, subCode, periodId]
      );

      return rows[0];
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get total grade count
   */
  static async getTotalCount(filters = {}) {
    try {
      let query = 'SELECT COUNT(*) as count FROM grade_records WHERE 1=1';
      const params = [];

      if (filters.school_year) {
        query += ' AND school_year = ?';
        params.push(filters.school_year);
      }

      if (filters.period_id) {
        query += ' AND period_id = ?';
        params.push(filters.period_id);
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
   * Check if student has grade for subject in period
   */
  static async hasGrade(userId, subCode, periodId, schoolYear) {
    try {
      const [rows] = await pool.query(
        `SELECT grade_id FROM grade_records 
         WHERE user_id = ? AND sub_code = ? AND period_id = ? AND school_year = ?`,
        [userId, subCode, periodId, schoolYear]
      );

      return rows.length > 0;
    } catch (error) {
      throw error;
    }
  }
}

module.exports = Grade;