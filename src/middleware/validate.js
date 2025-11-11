const { ValidationError } = require('../utils/errorTypes');

/**
 * Validate request body against schema
 * @param {Function} schema - Validation schema function
 */
const validateBody = (schema) => {
  return (req, res, next) => {
    try {
      const { error, value } = schema(req.body);

      if (error) {
        const errors = error.details.map((detail) => ({
          field: detail.path.join('.'),
          message: detail.message,
        }));

        throw new ValidationError('Validation failed', errors);
      }

      // Replace body with validated and sanitized data
      req.body = value;
      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Validate request params
 * @param {Function} schema - Validation schema function
 */
const validateParams = (schema) => {
  return (req, res, next) => {
    try {
      const { error, value } = schema(req.params);

      if (error) {
        const errors = error.details.map((detail) => ({
          field: detail.path.join('.'),
          message: detail.message,
        }));

        throw new ValidationError('Invalid parameters', errors);
      }

      req.params = value;
      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Validate request query
 * @param {Function} schema - Validation schema function
 */
const validateQuery = (schema) => {
  return (req, res, next) => {
    try {
      const { error, value } = schema(req.query);

      if (error) {
        const errors = error.details.map((detail) => ({
          field: detail.path.join('.'),
          message: detail.message,
        }));

        throw new ValidationError('Invalid query parameters', errors);
      }

      req.query = value;
      next();
    } catch (error) {
      next(error);
    }
  };
};

module.exports = {
  validateBody,
  validateParams,
  validateQuery,
};