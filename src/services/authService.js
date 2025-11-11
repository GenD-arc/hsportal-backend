const jwt = require('jsonwebtoken');
const config = require('../config/env');
const User = require('../models/User');
const { UnauthorizedError } = require('../utils/errorTypes');

class AuthService {
  /**
   * Generate JWT token
   * @param {Object} payload - User data to encode in token
   * @returns {String} JWT token
   */
  static generateToken(payload) {
    return jwt.sign(
      {
        userId: payload.user_id,
        email: payload.email,
        role: payload.role,
      },
      config.JWT_SECRET,
      {
        expiresIn: config.JWT_EXPIRES_IN,
      }
    );
  }

  /**
   * Verify JWT token
   * @param {String} token
   * @returns {Object} Decoded token payload
   */
  static verifyToken(token) {
    try {
      return jwt.verify(token, config.JWT_SECRET);
    } catch (error) {
      throw new UnauthorizedError('Invalid or expired token');
    }
  }

  /**
   * Login user
   * @param {String} identifier - User ID or email
   * @param {String} password - Plain text password
   * @returns {Object} User data and token
   */
  static async login(identifier, password) {
    try {
      // Find user by user_id or email
      const user = await User.findByCredentials(identifier);

      if (!user) {
        throw new UnauthorizedError('Invalid credentials');
      }

      // Check if account is active
      if (user.status !== 'active') {
        throw new UnauthorizedError('Account is not active');
      }

      // Verify password
      const isPasswordValid = await User.verifyPassword(password, user.password);

      if (!isPasswordValid) {
        throw new UnauthorizedError('Invalid credentials');
      }

      // Update last login
      await User.updateLastLogin(user.user_id);

      // Generate token
      const token = this.generateToken(user);

      // Remove password from user object
      const { password: _, ...userWithoutPassword } = user;

      return {
        user: userWithoutPassword,
        token,
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Validate user session
   * @param {String} token - JWT token
   * @returns {Object} User data
   */
  static async validateSession(token) {
    try {
      // Verify token
      const decoded = this.verifyToken(token);

      // Get user from database
      const user = await User.findById(decoded.userId);

      if (!user) {
        throw new UnauthorizedError('User not found');
      }

      if (user.status !== 'active') {
        throw new UnauthorizedError('Account is not active');
      }

      // Remove password
      const { password: _, ...userWithoutPassword } = user;

      return userWithoutPassword;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Change password
   * @param {String} userId
   * @param {String} oldPassword
   * @param {String} newPassword
   * @returns {Boolean}
   */
  static async changePassword(userId, oldPassword, newPassword) {
    try {
      return await User.changePassword(userId, oldPassword, newPassword);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Reset password (admin only)
   * @param {String} userId
   * @param {String} newPassword
   * @returns {Boolean}
   */
  static async resetPassword(userId, newPassword) {
    try {
      await User.update(userId, { password: newPassword });
      return true;
    } catch (error) {
      throw error;
    }
  }
}

module.exports = AuthService;