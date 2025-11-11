/**
 * Generate unique ID with prefix
 * @param {String} prefix - ID prefix (e.g., 'SID', 'TID', 'admin')
 * @param {Number} lastId - Last ID number
 * @returns {String} Generated ID
 */
const generateUserId = (prefix, lastId = 0) => {
  const nextId = lastId + 1;
  const paddedId = String(nextId).padStart(3, '0');
  return `${prefix}-${paddedId}`;
};

/**
 * Validate email format
 * @param {String} email
 * @returns {Boolean}
 */
const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Validate date format (YYYY-MM-DD)
 * @param {String} date
 * @returns {Boolean}
 */
const isValidDate = (date) => {
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(date)) return false;
  
  const dateObj = new Date(date);
  return dateObj instanceof Date && !isNaN(dateObj);
};

/**
 * Check if year level is JHS (7-10)
 * @param {String} yearLevel
 * @returns {Boolean}
 */
const isJHS = (yearLevel) => {
  return ['7', '8', '9', '10'].includes(yearLevel);
};

/**
 * Check if year level is SHS (11-12)
 * @param {String} yearLevel
 * @returns {Boolean}
 */
const isSHS = (yearLevel) => {
  return ['11', '12'].includes(yearLevel);
};

/**
 * Calculate age from date of birth
 * @param {String|Date} dateOfBirth
 * @returns {Number}
 */
const calculateAge = (dateOfBirth) => {
  const today = new Date();
  const birthDate = new Date(dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  
  return age;
};

/**
 * Format school year (e.g., 2024-2025)
 * @param {Number} startYear
 * @returns {String}
 */
const formatSchoolYear = (startYear) => {
  return `${startYear}-${startYear + 1}`;
};

/**
 * Validate school year format
 * @param {String} schoolYear
 * @returns {Boolean}
 */
const isValidSchoolYear = (schoolYear) => {
  const regex = /^\d{4}-\d{4}$/;
  if (!regex.test(schoolYear)) return false;
  
  const [start, end] = schoolYear.split('-').map(Number);
  return end === start + 1;
};

/**
 * Calculate final grade remark (Passed/Failed)
 * @param {Number} grade
 * @param {Number} passingGrade
 * @returns {String}
 */
const calculateRemark = (grade, passingGrade = 75) => {
  return grade >= passingGrade ? 'Passed' : 'Failed';
};

/**
 * Sanitize user input (remove extra spaces, trim)
 * @param {String} input
 * @returns {String}
 */
const sanitizeInput = (input) => {
  if (typeof input !== 'string') return input;
  return input.trim().replace(/\s+/g, ' ');
};

/**
 * Check if grading period is currently open
 * @param {Date} startDate
 * @param {Date} endDate
 * @returns {Boolean}
 */
const isGradingPeriodActive = (startDate, endDate) => {
  const today = new Date();
  const start = new Date(startDate);
  const end = new Date(endDate);
  
  return today >= start && today <= end;
};

module.exports = {
  generateUserId,
  isValidEmail,
  isValidDate,
  isJHS,
  isSHS,
  calculateAge,
  formatSchoolYear,
  isValidSchoolYear,
  calculateRemark,
  sanitizeInput,
  isGradingPeriodActive,
};