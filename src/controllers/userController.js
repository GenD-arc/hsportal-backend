const User = require('../models/User');
const Student = require('../models/Student');
const Teacher = require('../models/Teacher');
const Admin = require('../models/Admin');
const { successResponse, errorResponse } = require('../utils/responseHandler');
const { BadRequestError, NotFoundError } = require('../utils/errorTypes');
const { ROLES } = require('../config/constants');
const { generateUserId } = require('../utils/helpers');

/**
 * Get all users
 * GET /api/users
 */
exports.getAllUsers = async (req, res, next) => {
  try {
    const { role, status } = req.query;

    const filters = {};
    if (role) filters.role = role;
    if (status) filters.status = status;

    const users = await User.findAll(filters);

    return successResponse(res, 'Users retrieved successfully', users, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get user by ID
 * GET /api/users/:userId
 */
exports.getUserById = async (req, res, next) => {
  try {
    const { userId } = req.params;

    // Get user from tblusers
    const user = await User.findById(userId);

    if (!user) {
      throw new NotFoundError('User not found');
    }

    // Get role-specific info
    let userInfo = null;
    switch (user.role) {
      case ROLES.STUDENT:
        userInfo = await Student.findById(userId);
        break;
      case ROLES.TEACHER:
      case ROLES.ADVISER:
        userInfo = await Teacher.findById(userId);
        break;
      case ROLES.ADMIN:
        userInfo = await Admin.findById(userId);
        break;
    }

    // Remove password
    const { password, ...userWithoutPassword } = user;

    return successResponse(
      res,
      'User retrieved successfully',
      {
        ...userWithoutPassword,
        profile: userInfo,
      },
      200
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Create new user
 * POST /api/users
 */
exports.createUser = async (req, res, next) => {
  try {
    const { role, email, password, ...profileData } = req.body;

    // Validate required fields
    if (!role || !email || !password) {
      throw new BadRequestError('Role, email, and password are required');
    }

    // Generate user_id based on role
    let userIdPrefix;
    switch (role) {
      case ROLES.STUDENT:
        userIdPrefix = 'SID';
        break;
      case ROLES.TEACHER:
      case ROLES.ADVISER:
        userIdPrefix = 'TID';
        break;
      case ROLES.ADMIN:
        userIdPrefix = 'admin';
        break;
      default:
        throw new BadRequestError('Invalid role');
    }

    // Get last user ID for this role
    const users = await User.findByRole(role);
    const lastId = users.length > 0 ? parseInt(users[0].user_id.split('-')[1]) || 0 : 0;
    const userId = generateUserId(userIdPrefix, lastId);

    // Create user in tblusers
    const userData = {
      user_id: userId,
      email,
      password,
      role,
      status: 'active',
    };

    await User.create(userData);

    // Create role-specific profile
    const roleProfileData = {
      user_id: userId,
      email,
      ...profileData,
    };

    let profile;
    switch (role) {
      case ROLES.STUDENT:
        profile = await Student.create(roleProfileData);
        break;
      case ROLES.TEACHER:
      case ROLES.ADVISER:
        profile = await Teacher.create({ ...roleProfileData, position: role });
        break;
      case ROLES.ADMIN:
        profile = await Admin.create(roleProfileData);
        break;
    }

    // Get created user
    const createdUser = await User.findById(userId);
    const { password: _, ...userWithoutPassword } = createdUser;

    return successResponse(
      res,
      'User created successfully',
      {
        ...userWithoutPassword,
        profile,
      },
      201
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Update user
 * PUT /api/users/:userId
 */
exports.updateUser = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { email, status, role, ...profileData } = req.body;

    // Get user
    const user = await User.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    // Update tblusers table
    const userUpdates = {};
    if (email) userUpdates.email = email;
    if (status) userUpdates.status = status;

    if (Object.keys(userUpdates).length > 0) {
      await User.update(userId, userUpdates);
    }

    // Update role-specific profile
    let updatedProfile = null;
    if (Object.keys(profileData).length > 0) {
      switch (user.role) {
        case ROLES.STUDENT:
          updatedProfile = await Student.update(userId, profileData);
          break;
        case ROLES.TEACHER:
        case ROLES.ADVISER:
          updatedProfile = await Teacher.update(userId, profileData);
          break;
        case ROLES.ADMIN:
          updatedProfile = await Admin.update(userId, profileData);
          break;
      }
    }

    // Get updated user
    const updatedUser = await User.findById(userId);
    const { password, ...userWithoutPassword } = updatedUser;

    return successResponse(
      res,
      'User updated successfully',
      {
        ...userWithoutPassword,
        profile: updatedProfile,
      },
      200
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Delete user
 * DELETE /api/users/:userId
 */
exports.deleteUser = async (req, res, next) => {
  try {
    const { userId } = req.params;

    // Check if user exists
    const user = await User.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    // Delete role-specific profile first (due to foreign key constraints)
    switch (user.role) {
      case ROLES.STUDENT:
        await Student.delete(userId);
        break;
      case ROLES.TEACHER:
      case ROLES.ADVISER:
        await Teacher.delete(userId);
        break;
      case ROLES.ADMIN:
        await Admin.delete(userId);
        break;
    }

    // Delete user from tblusers (cascade should handle this, but being explicit)
    await User.delete(userId);

    return successResponse(res, 'User deleted successfully', null, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Activate user account
 * PATCH /api/users/:userId/activate
 */
exports.activateUser = async (req, res, next) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    await User.activate(userId);

    return successResponse(res, 'User activated successfully', null, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Deactivate user account
 * PATCH /api/users/:userId/deactivate
 */
exports.deactivateUser = async (req, res, next) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    await User.deactivate(userId);

    return successResponse(res, 'User deactivated successfully', null, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Get user statistics
 * GET /api/users/stats
 */
exports.getUserStats = async (req, res, next) => {
  try {
    const stats = {
      total: await User.getTotalCount(),
      students: await User.countByRole(ROLES.STUDENT),
      teachers: await User.countByRole(ROLES.TEACHER),
      advisers: await User.countByRole(ROLES.ADVISER),
      admins: await User.countByRole(ROLES.ADMIN),
      active: await User.getTotalCount({ status: 'active' }),
      inactive: await User.getTotalCount({ status: 'inactive' }),
      archived: await User.getTotalCount({ status: 'archived' }),
    };

    return successResponse(res, 'User statistics retrieved successfully', stats, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Check if email exists
 * POST /api/users/check-email
 */
exports.checkEmail = async (req, res, next) => {
  try {
    const { email, excludeUserId } = req.body;

    if (!email) {
      throw new BadRequestError('Email is required');
    }

    const exists = await User.emailExists(email, excludeUserId);

    return successResponse(
      res,
      'Email check completed',
      {
        exists,
        available: !exists,
      },
      200
    );
  } catch (error) {
    next(error);
  }
};