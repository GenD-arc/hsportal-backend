const config = require('../config/env');

/**
 * Log levels
 */
const LogLevel = {
  INFO: 'INFO',
  WARN: 'WARN',
  ERROR: 'ERROR',
  DEBUG: 'DEBUG',
};

/**
 * Format log message
 */
const formatMessage = (level, message, meta = {}) => {
  const timestamp = new Date().toISOString();
  return {
    timestamp,
    level,
    message,
    ...meta,
  };
};

/**
 * Log info message
 */
const info = (message, meta = {}) => {
  const log = formatMessage(LogLevel.INFO, message, meta);
  console.log('ℹ️ ', JSON.stringify(log, null, 2));
};

/**
 * Log warning message
 */
const warn = (message, meta = {}) => {
  const log = formatMessage(LogLevel.WARN, message, meta);
  console.warn('⚠️ ', JSON.stringify(log, null, 2));
};

/**
 * Log error message
 */
const error = (message, meta = {}) => {
  const log = formatMessage(LogLevel.ERROR, message, meta);
  console.error('❌', JSON.stringify(log, null, 2));
};

/**
 * Log debug message (only in development)
 */
const debug = (message, meta = {}) => {
  if (config.NODE_ENV === 'development') {
    const log = formatMessage(LogLevel.DEBUG, message, meta);
    console.debug('🐛', JSON.stringify(log, null, 2));
  }
};

module.exports = {
  info,
  warn,
  error,
  debug,
};