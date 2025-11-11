const { pool } = require('../config/database');
const { NotFoundError, ConflictError, BadRequestError } = require('../utils/errorTypes');

class GradeSubmission {
  /**
   * Find submission by ID
   */
  static async findById(submissionId) {
    try {
      const [rows] = await pool.query(
        `SELECT gs.*, 
                sub.sub_name,
                sec.section_name, sec.yearlevel,
                t.fname as teacher_fname, t.lname as teacher_lname,
                CONCAT(t.fname, ' ', t.lname) as teacher_name,
                gp.grading_period as period_name
         FROM grade_submissions gs
         JOIN subject_info sub ON gs.sub_code = sub.sub_code
         JOIN section_info sec ON gs.section_id = sec.section_id
         JOIN teacher_info t ON gs.teacher_id = t.user_id
         JOIN grading_periods gp ON gs.period_id = gp.period_id
         WHERE gs.submission_id = ?`,
        [submissionId]
      );
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get all submissions with optional filters
   */
  static async findAll(filters = {}) {
    try {
      let query = `
        SELECT gs.*, 
               sub.sub_name,
               sec.section_name, sec.yearlevel,
               t.fname as teacher_fname, t.lname as teacher_lname,
               CONCAT(t.fname, ' ', t.lname) as teacher_name,
               gp.grading_period as period_name
        FROM grade_submissions gs
        JOIN subject_info sub ON gs.sub_code = sub.sub_code
        JOIN section_info sec ON gs.section_id = sec.section_id
        JOIN teacher_info t ON gs.teacher_id = t.user_id
        JOIN grading_periods gp ON gs.period_id = gp.period_id
        WHERE 1=1
      `;
      const params = [];

      // Apply filters
      if (filters.sub_code) {
        query += ' AND gs.sub_code = ?';
        params.push(filters.sub_code);
      }

      if (filters.section_id) {
        query += ' AND gs.section_id = ?';
        params.push(filters.section_id);
      }

      if (filters.teacher_id) {
        query += ' AND gs.teacher_id = ?';
        params.push(filters.teacher_id);
      }

      if (filters.school_year) {
        query += ' AND gs.school_year = ?';
        params.push(filters.school_year);
      }

      if (filters.period_id) {
        query += ' AND gs.period_id = ?';
        params.push(filters.period_id);
      }

      if (filters.can_edit !== undefined) {
        query += ' AND gs.can_edit = ?';
        params.push(filters.can_edit);
      }

      // Order by submission date (most recent first)
      query += ' ORDER BY gs.submitted_at DESC';

      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get submissions by teacher
   */
  static async findByTeacher(teacherId, filters = {}) {
    try {
      let query = `
        SELECT gs.*, 
               sub.sub_name,
               sec.section_name, sec.yearlevel,
               gp.grading_period as period_name
        FROM grade_submissions gs
        JOIN subject_info sub ON gs.sub_code = sub.sub_code
        JOIN section_info sec ON gs.section_id = sec.section_id
        JOIN grading_periods gp ON gs.period_id = gp.period_id
        WHERE gs.teacher_id = ?
      `;
      const params = [teacherId];

      if (filters.school_year) {
        query += ' AND gs.school_year = ?';
        params.push(filters.school_year);
      }

      if (filters.period_id) {
        query += ' AND gs.period_id = ?';
        params.push(filters.period_id);
      }

      query += ' ORDER BY gs.submitted_at DESC';

      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Find submission by unique key (sub_code, section_id, teacher_id, school_year, period_id)
   */
  static async findByKey(subCode, sectionId, teacherId, schoolYear, periodId) {
    try {
      const [rows] = await pool.query(
        `SELECT gs.*, 
                sub.sub_name,
                sec.section_name, sec.yearlevel,
                t.fname as teacher_fname, t.lname as teacher_lname,
                CONCAT(t.fname, ' ', t.lname) as teacher_name,
                gp.grading_period as period_name
         FROM grade_submissions gs
         JOIN subject_info sub ON gs.sub_code = sub.sub_code
         JOIN section_info sec ON gs.section_id = sec.section_id
         JOIN teacher_info t ON gs.teacher_id = t.user_id
         JOIN grading_periods gp ON gs.period_id = gp.period_id
         WHERE gs.sub_code = ? AND gs.section_id = ? AND gs.teacher_id = ? 
         AND gs.school_year = ? AND gs.period_id = ?`,
        [subCode, sectionId, teacherId, schoolYear, periodId]
      );
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Create new submission
   */
  static async create(submissionData) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const { sub_code, section_id, teacher_id, school_year, period_id } = submissionData;

      // Check if submission already exists
      const existing = await this.findByKey(
        sub_code,
        section_id,
        teacher_id,
        school_year,
        period_id
      );

      if (existing) {
        // Update submission count
        await connection.query(
          `UPDATE grade_submissions 
           SET submission_count = submission_count + 1, 
               submitted_at = CURRENT_TIMESTAMP,
               can_edit = 0
           WHERE submission_id = ?`,
          [existing.submission_id]
        );

        await connection.commit();
        return await this.findById(existing.submission_id);
      }

      // Insert new submission
      const [result] = await connection.query(
        `INSERT INTO grade_submissions 
         (sub_code, section_id, teacher_id, school_year, period_id, submission_count, can_edit)
         VALUES (?, ?, ?, ?, ?, 1, 0)`,
        [sub_code, section_id, teacher_id, school_year, period_id]
      );

      // Update all grade records with this submission_id
      await connection.query(
        `UPDATE grade_records 
         SET submission_id = ?
         WHERE sub_code = ? AND section_id = ? AND teacher_id = ? 
         AND school_year = ? AND period_id = ?`,
        [result.insertId, sub_code, section_id, teacher_id, school_year, period_id]
      );

      await connection.commit();

      // Return created submission
      return await this.findById(result.insertId);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  /**
   * Lock submission (prevent editing)
   */
  static async lock(submissionId) {
    try {
      const submission = await this.findById(submissionId);
      if (!submission) {
        throw new NotFoundError('Submission not found');
      }

      await pool.query('UPDATE grade_submissions SET can_edit = 0 WHERE submission_id = ?', [
        submissionId,
      ]);

      return await this.findById(submissionId);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Unlock submission (allow editing)
   */
  static async unlock(submissionId) {
    try {
      const submission = await this.findById(submissionId);
      if (!submission) {
        throw new NotFoundError('Submission not found');
      }

      await pool.query('UPDATE grade_submissions SET can_edit = 1 WHERE submission_id = ?', [
        submissionId,
      ]);

      return await this.findById(submissionId);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Check if teacher can edit grades for a submission
   */
  static async canEdit(subCode, sectionId, teacherId, schoolYear, periodId) {
    try {
      const submission = await this.findByKey(
        subCode,
        sectionId,
        teacherId,
        schoolYear,
        periodId
      );

      if (!submission) {
        // No submission yet, can edit
        return {
          can_edit: true,
          reason: 'No submission exists yet',
        };
      }

      if (submission.can_edit === 1) {
        return {
          can_edit: true,
          reason: 'Submission is unlocked for editing',
        };
      }

      return {
        can_edit: false,
        reason: 'Grades have been submitted and locked',
        submission_id: submission.submission_id,
        submitted_at: submission.submitted_at,
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Delete submission
   */
  static async delete(submissionId) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const submission = await this.findById(submissionId);
      if (!submission) {
        throw new NotFoundError('Submission not found');
      }

      // Remove submission_id from grade records
      await connection.query(
        `UPDATE grade_records 
         SET submission_id = NULL
         WHERE submission_id = ?`,
        [submissionId]
      );

      // Delete submission
      await connection.query('DELETE FROM grade_submissions WHERE submission_id = ?', [
        submissionId,
      ]);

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
   * Get submission statistics
   */
  static async getStatistics(filters = {}) {
    try {
      let query = 'SELECT COUNT(*) as total, SUM(can_edit) as unlocked FROM grade_submissions WHERE 1=1';
      const params = [];

      if (filters.school_year) {
        query += ' AND school_year = ?';
        params.push(filters.school_year);
      }

      if (filters.period_id) {
        query += ' AND period_id = ?';
        params.push(filters.period_id);
      }

      const [rows] = await pool.query(query, params);
      return {
        total: rows[0].total,
        locked: rows[0].total - rows[0].unlocked,
        unlocked: rows[0].unlocked,
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get teacher's submission summary
   */
  static async getTeacherSummary(teacherId, schoolYear, periodId) {
    try {
      const [rows] = await pool.query(
        `SELECT 
           COUNT(*) as total_submissions,
           SUM(CASE WHEN can_edit = 0 THEN 1 ELSE 0 END) as locked,
           SUM(CASE WHEN can_edit = 1 THEN 1 ELSE 0 END) as unlocked
         FROM grade_submissions
         WHERE teacher_id = ? AND school_year = ? AND period_id = ?`,
        [teacherId, schoolYear, periodId]
      );

      return rows[0];
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get pending submissions (teachers who haven't submitted yet)
   */
  static async getPendingSubmissions(schoolYear, periodId) {
    try {
      // Get all assignments for the period
      const [assignments] = await pool.query(
        `SELECT DISTINCT 
                ssa.sub_code, ssa.section_id, ssa.teacher_id,
                sub.sub_name, sec.section_name,
                t.fname, t.lname,
                CONCAT(t.fname, ' ', t.lname) as teacher_name
         FROM subject_section_assignments ssa
         JOIN subject_info sub ON ssa.sub_code = sub.sub_code
         JOIN section_info sec ON ssa.section_id = sec.section_id
         JOIN teacher_info t ON ssa.teacher_id = t.user_id
         WHERE ssa.school_year = ?`,
        [schoolYear]
      );

      // Get all submissions for the period
      const [submissions] = await pool.query(
        `SELECT sub_code, section_id, teacher_id
         FROM grade_submissions
         WHERE school_year = ? AND period_id = ?`,
        [schoolYear, periodId]
      );

      // Find assignments without submissions
      const pending = assignments.filter((assignment) => {
        return !submissions.some(
          (submission) =>
            submission.sub_code === assignment.sub_code &&
            submission.section_id === assignment.section_id &&
            submission.teacher_id === assignment.teacher_id
        );
      });

      return pending;
    } catch (error) {
      throw error;
    }
  }
}

module.exports = GradeSubmission;