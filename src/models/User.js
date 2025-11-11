const { pool } = require('../config/database');
const bcrypt = require('bcrypt');
const { NotFoundError, ConflictError } = require('../utils/errorTypes');

class User {
  /**
   * Find user by user_id
   */
  static async findById(userId) {
    try {
      const [rows] = await pool.query(
        'SELECT * FROM tblusers WHERE user_id = ?',
        [userId]
      );
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Find user by email
   */
  static async findByEmail(email) {
    try {
      const [rows] = await pool.query(
        'SELECT * FROM tblusers WHERE email = ?',
        [email]
      );
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Find user by user_id or email
   */
  static async findByCredentials(identifier) {
    try {
      const [rows] = await pool.query(
        'SELECT * FROM tblusers WHERE user_id = ? OR email = ?',
        [identifier, identifier]
      );
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get all users with optional filters
   */
  static async findAll(filters = {}) {
    try {
      let query = 'SELECT user_id, email, status, role, last_login, created_at, updated_at FROM tblusers WHERE 1=1';
      const params = [];

      // Apply filters
      if (filters.role) {
        query += ' AND role = ?';
        params.push(filters.role);
      }

      if (filters.status) {
        query += ' AND status = ?';
        params.push(filters.status);
      }

      // Order by created_at
      query += ' ORDER BY created_at DESC';

      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get users by role
   */
  static async findByRole(role) {
    try {
      const [rows] = await pool.query(
        'SELECT user_id, email, status, role, last_login, created_at FROM tblusers WHERE role = ?',
        [role]
      );
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Create new user
   */
  static async create(userData) {
    try {
      const { user_id, email, password, role, status = 'active' } = userData;

      // Check if user already exists
      const existingUser = await this.findById(user_id);
      if (existingUser) {
        throw new ConflictError('User ID already exists');
      }

      // Check if email already exists
      const existingEmail = await this.findByEmail(email);
      if (existingEmail) {
        throw new ConflictError('Email already exists');
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Insert user
      const [result] = await pool.query(
        `INSERT INTO tblusers (user_id, email, password, role, status) 
         VALUES (?, ?, ?, ?, ?)`,
        [user_id, email, hashedPassword, role, status]
      );

      // Return created user (without password)
      return await this.findById(user_id);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Update user
   */
  static async update(userId, updateData) {
    try {
      // Check if user exists
      const user = await this.findById(userId);
      if (!user) {
        throw new NotFoundError('User not found');
      }

      // Build update query dynamically
      const allowedFields = ['email', 'password', 'status', 'role'];
      const updates = [];
      const params = [];

      for (const [key, value] of Object.entries(updateData)) {
        if (allowedFields.includes(key) && value !== undefined) {
          if (key === 'password') {
            // Hash password if updating
            const hashedPassword = await bcrypt.hash(value, 10);
            updates.push('password = ?');
            params.push(hashedPassword);
          } else {
            updates.push(`${key} = ?`);
            params.push(value);
          }
        }
      }

      if (updates.length === 0) {
        return user;
      }

      // Add userId to params
      params.push(userId);

      // Execute update
      await pool.query(
        `UPDATE tblusers SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP 
         WHERE user_id = ?`,
        params
      );

      // Return updated user
      return await this.findById(userId);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Update last login timestamp
   */
  static async updateLastLogin(userId) {
    try {
      await pool.query(
        'UPDATE tblusers SET last_login = CURRENT_TIMESTAMP WHERE user_id = ?',
        [userId]
      );
      return true;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Change password
   */
  static async changePassword(userId, oldPassword, newPassword) {
    try {
      // Get user with password
      const user = await this.findById(userId);
      if (!user) {
        throw new NotFoundError('User not found');
      }

      // Verify old password
      const isMatch = await bcrypt.compare(oldPassword, user.password);
      if (!isMatch) {
        throw new Error('Current password is incorrect');
      }

      // Hash new password
      const hashedPassword = await bcrypt.hash(newPassword, 10);

      // Update password
      await pool.query(
        'UPDATE tblusers SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?',
        [hashedPassword, userId]
      );

      return true;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Verify password
   */
  static async verifyPassword(plainPassword, hashedPassword) {
    try {
      return await bcrypt.compare(plainPassword, hashedPassword);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Soft delete user (set status to archived)
   */
  static async softDelete(userId) {
    try {
      const user = await this.findById(userId);
      if (!user) {
        throw new NotFoundError('User not found');
      }

      await pool.query(
        'UPDATE tblusers SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?',
        ['archived', userId]
      );

      return true;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Hard delete user (permanent deletion)
   */
  static async delete(userId) {
    try {
      const user = await this.findById(userId);
      if (!user) {
        throw new NotFoundError('User not found');
      }

      const [result] = await pool.query(
        'DELETE FROM tblusers WHERE user_id = ?',
        [userId]
      );

      return result.affectedRows > 0;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Activate user account
   */
  static async activate(userId) {
    try {
      await pool.query(
        'UPDATE tblusers SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?',
        ['active', userId]
      );
      return true;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Deactivate user account
   */
  static async deactivate(userId) {
    try {
      await pool.query(
        'UPDATE tblusers SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?',
        ['inactive', userId]
      );
      return true;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Check if email exists
   */
  static async emailExists(email, excludeUserId = null) {
    try {
      let query = 'SELECT user_id FROM tblusers WHERE email = ?';
      const params = [email];

      if (excludeUserId) {
        query += ' AND user_id != ?';
        params.push(excludeUserId);
      }

      const [rows] = await pool.query(query, params);
      return rows.length > 0;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get user count by role
   */
  static async countByRole(role) {
    try {
      const [rows] = await pool.query(
        'SELECT COUNT(*) as count FROM tblusers WHERE role = ? AND status = ?',
        [role, 'active']
      );
      return rows[0].count;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get total user count
   */
  static async getTotalCount(filters = {}) {
    try {
      let query = 'SELECT COUNT(*) as count FROM tblusers WHERE 1=1';
      const params = [];

      if (filters.role) {
        query += ' AND role = ?';
        params.push(filters.role);
      }

      if (filters.status) {
        query += ' AND status = ?';
        params.push(filters.status);
      }

      const [rows] = await pool.query(query, params);
      return rows[0].count;
    } catch (error) {
      throw error;
    }
  }
}

module.exports = User;