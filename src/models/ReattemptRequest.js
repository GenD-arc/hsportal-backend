const { pool } = require('../config/database');
const { NotFoundError, ConflictError, BadRequestError } = require('../utils/errorTypes');

class ReattemptRequest {
  /**
   * Find request by ID
   */
  static async findById(requestId) {
    try {
      const [rows] = await pool.query(
        `SELECT rr.*, 
                t.fname as teacher_fname, t.lname as teacher_lname,
                CONCAT(t.fname, ' ', t.lname) as teacher_name,
                a.fname as approver_fname, a.lname as approver_lname,
                CONCAT(a.fname, ' ', a.lname) as approver_name
         FROM reattempt_requests rr
         JOIN teacher_info t ON rr.teacher_id = t.user_id
         LEFT JOIN admin_info a ON rr.approved_by = a.user_id
         WHERE rr.request_id = ?`,
        [requestId]
      );
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get all requests with optional filters
   */
  static async findAll(filters = {}) {
    try {
      let query = `
        SELECT rr.*, 
               t.fname as teacher_fname, t.lname as teacher_lname,
               CONCAT(t.fname, ' ', t.lname) as teacher_name,
               a.fname as approver_fname, a.lname as approver_lname,
               CONCAT(a.fname, ' ', a.lname) as approver_name
        FROM reattempt_requests rr
        JOIN teacher_info t ON rr.teacher_id = t.user_id
        LEFT JOIN admin_info a ON rr.approved_by = a.user_id
        WHERE 1=1
      `;
      const params = [];

      // Apply filters
      if (filters.teacher_id) {
        query += ' AND rr.teacher_id = ?';
        params.push(filters.teacher_id);
      }

      if (filters.section_id) {
        query += ' AND rr.section_id = ?';
        params.push(filters.section_id);
      }

      if (filters.school_year) {
        query += ' AND rr.school_year = ?';
        params.push(filters.school_year);
      }

      if (filters.period_id) {
        query += ' AND rr.period_id = ?';
        params.push(filters.period_id);
      }

      if (filters.status) {
        query += ' AND rr.status = ?';
        params.push(filters.status);
      }

      // Order by requested date (most recent first)
      query += ' ORDER BY rr.requested_at DESC';

      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get requests by teacher
   */
  static async findByTeacher(teacherId, filters = {}) {
    try {
      let query = `
        SELECT rr.*, 
               a.fname as approver_fname, a.lname as approver_lname,
               CONCAT(a.fname, ' ', a.lname) as approver_name
        FROM reattempt_requests rr
        LEFT JOIN admin_info a ON rr.approved_by = a.user_id
        WHERE rr.teacher_id = ?
      `;
      const params = [teacherId];

      if (filters.school_year) {
        query += ' AND rr.school_year = ?';
        params.push(filters.school_year);
      }

      if (filters.status) {
        query += ' AND rr.status = ?';
        params.push(filters.status);
      }

      query += ' ORDER BY rr.requested_at DESC';

      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get pending requests
   */
  static async getPending(filters = {}) {
    try {
      let query = `
        SELECT rr.*, 
               t.fname as teacher_fname, t.lname as teacher_lname,
               CONCAT(t.fname, ' ', t.lname) as teacher_name
        FROM reattempt_requests rr
        JOIN teacher_info t ON rr.teacher_id = t.user_id
        WHERE rr.status = 'Pending'
      `;
      const params = [];

      if (filters.school_year) {
        query += ' AND rr.school_year = ?';
        params.push(filters.school_year);
      }

      query += ' ORDER BY rr.requested_at ASC';

      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Create new request
   */
  static async create(requestData) {
    try {
      const {
        sub_code,
        subject_name,
        section_id,
        section_name,
        teacher_id,
        school_year,
        period_id,
        grading_period,
        reason,
      } = requestData;

      // Validate required fields
      if (
        !sub_code ||
        !subject_name ||
        !section_id ||
        !section_name ||
        !teacher_id ||
        !school_year ||
        !period_id ||
        !grading_period ||
        !reason
      ) {
        throw new BadRequestError('All fields are required');
      }

      // Check if there's already a pending or approved request
      const [existing] = await pool.query(
        `SELECT request_id FROM reattempt_requests 
         WHERE sub_code = ? AND section_id = ? AND teacher_id = ? 
         AND school_year = ? AND period_id = ? 
         AND status IN ('Pending', 'Approved')`,
        [sub_code, section_id, teacher_id, school_year, period_id]
      );

      if (existing.length > 0) {
        throw new ConflictError(
          'You already have a pending or approved request for this subject and section'
        );
      }

      // Insert request
      const [result] = await pool.query(
        `INSERT INTO reattempt_requests 
         (sub_code, subject_name, section_id, section_name, teacher_id, 
          school_year, period_id, grading_period, reason, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending')`,
        [
          sub_code,
          subject_name,
          section_id,
          section_name,
          teacher_id,
          school_year,
          period_id,
          grading_period,
          reason,
        ]
      );

      // Return created request
      return await this.findById(result.insertId);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Approve request
   */
  static async approve(requestId, approvedBy, expirationHours = 24) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const request = await this.findById(requestId);
      if (!request) {
        throw new NotFoundError('Request not found');
      }

      if (request.status !== 'Pending') {
        throw new BadRequestError(`Request is already ${request.status.toLowerCase()}`);
      }

      // Calculate expiration time
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + expirationHours);

      // Update request status
      await connection.query(
        `UPDATE reattempt_requests 
         SET status = 'Approved', 
             approved_by = ?,
             approved_at = CURRENT_TIMESTAMP,
             expires_at = ?
         WHERE request_id = ?`,
        [approvedBy, expiresAt, requestId]
      );

      // Unlock the submission
      await connection.query(
        `UPDATE grade_submissions 
         SET can_edit = 1
         WHERE sub_code = ? AND section_id = ? AND teacher_id = ? 
         AND school_year = ? AND period_id = ?`,
        [
          request.sub_code,
          request.section_id,
          request.teacher_id,
          request.school_year,
          request.period_id,
        ]
      );

      await connection.commit();

      return await this.findById(requestId);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  /**
   * Reject request
   */
  static async reject(requestId, approvedBy) {
    try {
      const request = await this.findById(requestId);
      if (!request) {
        throw new NotFoundError('Request not found');
      }

      if (request.status !== 'Pending') {
        throw new BadRequestError(`Request is already ${request.status.toLowerCase()}`);
      }

      // Update request status
      await pool.query(
        `UPDATE reattempt_requests 
         SET status = 'Rejected', 
             approved_by = ?,
             approved_at = CURRENT_TIMESTAMP
         WHERE request_id = ?`,
        [approvedBy, requestId]
      );

      return await this.findById(requestId);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Complete request (after teacher has finished editing)
   */
  static async complete(requestId) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const request = await this.findById(requestId);
      if (!request) {
        throw new NotFoundError('Request not found');
      }

      if (request.status !== 'Approved') {
        throw new BadRequestError('Only approved requests can be completed');
      }

      // Update request status
      await connection.query(
        `UPDATE reattempt_requests 
         SET status = 'Completed'
         WHERE request_id = ?`,
        [requestId]
      );

      // Lock the submission again
      await connection.query(
        `UPDATE grade_submissions 
         SET can_edit = 0
         WHERE sub_code = ? AND section_id = ? AND teacher_id = ? 
         AND school_year = ? AND period_id = ?`,
        [
          request.sub_code,
          request.section_id,
          request.teacher_id,
          request.school_year,
          request.period_id,
        ]
      );

      await connection.commit();

      return await this.findById(requestId);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  /**
   * Cancel request (by teacher)
   */
  static async cancel(requestId, teacherId) {
    try {
      const request = await this.findById(requestId);
      if (!request) {
        throw new NotFoundError('Request not found');
      }

      if (request.teacher_id !== teacherId) {
        throw new BadRequestError('You can only cancel your own requests');
      }

      if (request.status !== 'Pending') {
        throw new BadRequestError(`Cannot cancel a ${request.status.toLowerCase()} request`);
      }

      // Delete request
      await pool.query('DELETE FROM reattempt_requests WHERE request_id = ?', [requestId]);

      return true;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Check for expired requests and lock them
   */
  static async checkExpired() {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Find expired approved requests
      const [expired] = await connection.query(
        `SELECT * FROM reattempt_requests 
         WHERE status = 'Approved' AND expires_at < NOW()`
      );

      for (const request of expired) {
        // Mark as completed
        await connection.query(
          `UPDATE reattempt_requests 
           SET status = 'Completed'
           WHERE request_id = ?`,
          [request.request_id]
        );

        // Lock submission
        await connection.query(
          `UPDATE grade_submissions 
           SET can_edit = 0
           WHERE sub_code = ? AND section_id = ? AND teacher_id = ? 
           AND school_year = ? AND period_id = ?`,
          [
            request.sub_code,
            request.section_id,
            request.teacher_id,
            request.school_year,
            request.period_id,
          ]
        );
      }

      await connection.commit();

      return expired.length;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  /**
   * Get request statistics
   */
  static async getStatistics(filters = {}) {
    try {
      let query = `
        SELECT 
          COUNT(*) as total,
          SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) as pending,
          SUM(CASE WHEN status = 'Approved' THEN 1 ELSE 0 END) as approved,
          SUM(CASE WHEN status = 'Rejected' THEN 1 ELSE 0 END) as rejected,
          SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) as completed
        FROM reattempt_requests
        WHERE 1=1
      `;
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
      return rows[0];
    } catch (error) {
      throw error;
    }
  }

  /**
   * Delete request
   */
  static async delete(requestId) {
    try {
      const request = await this.findById(requestId);
      if (!request) {
        throw new NotFoundError('Request not found');
      }

      await pool.query('DELETE FROM reattempt_requests WHERE request_id = ?', [requestId]);

      return true;
    } catch (error) {
      throw error;
    }
  }
}

module.exports = ReattemptRequest;