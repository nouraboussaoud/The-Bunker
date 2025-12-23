// Rate limiting for sensitive admin operations

const rateLimit = require('express-rate-limit');

// Rate limiter for score updates (prevent spam)
exports.scoreUpdateLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 30, // 30 requests per minute
  message: {
    success: false,
    message: 'Too many score updates. Please slow down and try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limiter for group generation
exports.groupGenerationLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 5, // 5 attempts per 5 minutes
  message: {
    success: false,
    message: 'Too many group generation attempts. Please wait before trying again.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limiter for final phase generation
exports.finalPhaseLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 5, // 5 attempts per 5 minutes
  message: {
    success: false,
    message: 'Too many final phase generation attempts. Please wait before trying again.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// General admin action rate limiter
exports.adminActionLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 60, // 60 requests per minute
  message: {
    success: false,
    message: 'Too many admin actions. Please slow down.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});
