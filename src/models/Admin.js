const { pool } = require('../config/database');
const { NotFoundError, ConflictError } = require('../utils/errorTypes');

class Admin {
  /**
   * Find admin by user_id
   */
  static async findById(userId) {
    try {
      const [rows] = await pool.query(
        'SELECT * FROM admin_info WHERE user_id = ?',
        [userId]
      );
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get all admins
   */
  static async findAll() {
    try {
      const [rows] = await pool.query(
        'SELECT * FROM admin_info ORDER BY lname, fname'
      );
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Create new admin
   */
  static async create(adminData) {
    try {
      const { user_id, fname, lname, mname, email, position } = adminData;

      // Check if admin already exists
      const existing = await this.findById(user_id);
      if (existing) {
        throw new ConflictError('Admin ID already exists');
      }

      // Insert admin info
      await pool.query(
        `INSERT INTO admin_info (user_id, fname, lname, mname, email, position)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [user_id, fname, lname, mname || null, email, position || 'Administrator']
      );

      // Return created admin
      return await this.findById(user_id);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Update admin
   */
  static async update(userId, updateData) {
    try {
      // Check if admin exists
      const admin = await this.findById(userId);
      if (!admin) {
        throw new NotFoundError('Admin not found');
      }

      // Build update query
      const allowedFields = ['fname', 'lname', 'mname', 'email', 'position'];
      const updates = [];
      const params = [];

      for (const [key, value] of Object.entries(updateData)) {
        if (allowedFields.includes(key)) {
          updates.push(`${key} = ?`);
          params.push(value);
        }
      }

      if (updates.length === 0) {
        return admin;
      }

      params.push(userId);

      // Execute update
      await pool.query(
        `UPDATE admin_info SET ${updates.join(', ')} WHERE user_id = ?`,
        params
      );

      // Return updated admin
      return await this.findById(userId);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Delete admin
   */
  static async delete(userId) {
    try {
      const admin = await this.findById(userId);
      if (!admin) {
        throw new NotFoundError('Admin not found');
      }

      // Delete admin (cascade will handle related records)
      await pool.query('DELETE FROM admin_info WHERE user_id = ?', [userId]);

      return true;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get total admin count
   */
  static async getTotalCount() {
    try {
      const [rows] = await pool.query('SELECT COUNT(*) as count FROM admin_info');
      return rows[0].count;
    } catch (error) {
      throw error;
    }
  }
}

module.exports = Admin;