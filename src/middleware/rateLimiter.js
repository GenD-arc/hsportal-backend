/**
 * Simple in-memory rate limiter
 * For production, consider using Redis
 */

const rateLimitStore = new Map();

/**
 * Rate limiter middleware
 * @param {Number} windowMs - Time window in milliseconds
 * @param {Number} maxRequests - Maximum number of requests per window
 */
const rateLimiter = (windowMs = 15 * 60 * 1000, maxRequests = 100) => {
  return (req, res, next) => {
    const identifier = req.ip || req.connection.remoteAddress;
    const now = Date.now();

    // Get user's request history
    if (!rateLimitStore.has(identifier)) {
      rateLimitStore.set(identifier, []);
    }

    const requests = rateLimitStore.get(identifier);

    // Remove old requests outside the time window
    const recentRequests = requests.filter(
      (timestamp) => now - timestamp < windowMs
    );

    // Check if limit exceeded
    if (recentRequests.length >= maxRequests) {
      return res.status(429).json({
        success: false,
        message: 'Too many requests. Please try again later.',
        retryAfter: Math.ceil(windowMs / 1000),
      });
    }

    // Add current request
    recentRequests.push(now);
    rateLimitStore.set(identifier, recentRequests);

    // Clean up old entries periodically
    if (Math.random() < 0.01) {
      cleanupRateLimitStore(windowMs);
    }

    next();
  };
};

/**
 * Clean up old entries from rate limit store
 */
const cleanupRateLimitStore = (windowMs) => {
  const now = Date.now();
  for (const [identifier, requests] of rateLimitStore.entries()) {
    const recentRequests = requests.filter(
      (timestamp) => now - timestamp < windowMs
    );
    if (recentRequests.length === 0) {
      rateLimitStore.delete(identifier);
    } else {
      rateLimitStore.set(identifier, recentRequests);
    }
  }
};

/**
 * Strict rate limiter for sensitive routes (e.g., login)
 */
const strictRateLimiter = rateLimiter(15 * 60 * 1000, 5); // 5 requests per 15 minutes

/**
 * Standard rate limiter for API routes
 */
const apiRateLimiter = rateLimiter(15 * 60 * 1000, 100); // 100 requests per 15 minutes

module.exports = {
  rateLimiter,
  strictRateLimiter,
  apiRateLimiter,
};