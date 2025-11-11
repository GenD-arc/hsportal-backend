const AuthService = require('../services/authService');
const { successResponse, errorResponse } = require('../utils/responseHandler');
const { BadRequestError, UnauthorizedError } = require('../utils/errorTypes');

/**
 * Login user
 * POST /api/auth/login
 */
exports.login = async (req, res, next) => {
  try {
    const { identifier, password } = req.body;

    // Validate input
    if (!identifier || !password) {
      throw new BadRequestError('User ID/Email and password are required');
    }

    // Authenticate user
    const result = await AuthService.login(identifier, password);

    return successResponse(res, 'Login successful', result, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get current user profile
 * GET /api/auth/me
 */
exports.getProfile = async (req, res, next) => {
  try {
    const { userId } = req.user;

    const User = require('../models/User');
    const user = await User.findById(userId);

    if (!user) {
      throw new UnauthorizedError('User not found');
    }

    // Remove password
    const { password, ...userWithoutPassword } = user;

    return successResponse(res, 'Profile retrieved successfully', userWithoutPassword, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Validate token
 * POST /api/auth/validate
 */
exports.validateToken = async (req, res, next) => {
  try {
    const { token } = req.body;

    if (!token) {
      throw new BadRequestError('Token is required');
    }

    const user = await AuthService.validateSession(token);

    return successResponse(res, 'Token is valid', { user }, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Change password
 * PUT /api/auth/change-password
 */
exports.changePassword = async (req, res, next) => {
  try {
    const { userId } = req.user;
    const { oldPassword, newPassword, confirmPassword } = req.body;

    // Validate input
    if (!oldPassword || !newPassword || !confirmPassword) {
      throw new BadRequestError('All password fields are required');
    }

    if (newPassword !== confirmPassword) {
      throw new BadRequestError('New password and confirm password do not match');
    }

    if (newPassword.length < 6) {
      throw new BadRequestError('New password must be at least 6 characters long');
    }

    if (oldPassword === newPassword) {
      throw new BadRequestError('New password must be different from old password');
    }

    // Change password
    await AuthService.changePassword(userId, oldPassword, newPassword);

    return successResponse(res, 'Password changed successfully', null, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Logout user
 * POST /api/auth/logout
 */
exports.logout = async (req, res, next) => {
  try {
    // In a stateless JWT system, logout is handled client-side
    // by removing the token from storage
    // This endpoint can be used for logging purposes

    return successResponse(res, 'Logout successful', null, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Refresh token
 * POST /api/auth/refresh
 */
exports.refreshToken = async (req, res, next) => {
  try {
    const { userId, role, email } = req.user;

    // Generate new token
    const token = AuthService.generateToken({ user_id: userId, role, email });

    return successResponse(res, 'Token refreshed successfully', { token }, 200);
  } catch (error) {
    next(error);
  }
};