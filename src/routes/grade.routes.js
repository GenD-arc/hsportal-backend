const express = require('express');
const router = express.Router();
const gradeController = require('../controllers/gradeController');
const { authenticate } = require('../middleware/auth');
const { authorize, isAdmin, isStudent } = require('../middleware/authorize');
const { ROLES } = require('../config/constants');

// All routes require authentication
router.use(authenticate);

/**
 * Student routes (own grades)
 */

/**
 * @route   GET /api/grades/my-grades
 * @desc    Get current student's grades
 * @access  Student
 */
router.get('/my-grades', isStudent, gradeController.getMyGrades);

/**
 * Teacher/Adviser routes (own teaching grades)
 */

/**
 * @route   GET /api/grades/my-teaching-grades
 * @desc    Get current teacher's teaching grades
 * @access  Teacher, Adviser
 */
router.get(
  '/my-teaching-grades',
  authorize([ROLES.TEACHER, ROLES.ADVISER, ROLES.ADMIN]),
  gradeController.getMyTeachingGrades
);

/**
 * Admin routes
 */

/**
 * @route   GET /api/grades/stats
 * @desc    Get grade statistics
 * @access  Admin
 */
router.get('/stats', isAdmin, gradeController.getGradeStats);

/**
 * @route   POST /api/grades/bulk
 * @desc    Bulk create/update grades
 * @access  Admin, Teacher, Adviser
 */
router.post(
  '/bulk',
  authorize([ROLES.ADMIN, ROLES.TEACHER, ROLES.ADVISER]),
  gradeController.bulkCreateGrades
);

/**
 * @route   GET /api/grades/student/:userId/average
 * @desc    Get student's average for a grading period
 * @access  Admin, Adviser, Teacher, Student (own only)
 */
router.get(
  '/student/:userId/average',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER, ROLES.STUDENT]),
  gradeController.getStudentAverage
);

/**
 * @route   GET /api/grades/student/:userId
 * @desc    Get grades by student
 * @access  Admin, Adviser, Teacher, Student (own only)
 */
router.get(
  '/student/:userId',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER, ROLES.STUDENT]),
  gradeController.getGradesByStudent
);

/**
 * @route   GET /api/grades/teacher/:teacherId
 * @desc    Get grades by teacher
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/teacher/:teacherId',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  gradeController.getGradesByTeacher
);

/**
 * @route   GET /api/grades/section/:sectionId/subject/:subCode/period/:periodId/statistics
 * @desc    Get section statistics for a subject
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/section/:sectionId/subject/:subCode/period/:periodId/statistics',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  gradeController.getSectionStatistics
);

/**
 * @route   GET /api/grades/section/:sectionId/subject/:subCode/period/:periodId
 * @desc    Get grades by section and subject
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/section/:sectionId/subject/:subCode/period/:periodId',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  gradeController.getGradesBySectionAndSubject
);

/**
 * @route   GET /api/grades
 * @desc    Get all grades
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  gradeController.getAllGrades
);

/**
 * @route   GET /api/grades/:gradeId
 * @desc    Get grade by ID
 * @access  Admin, Adviser, Teacher
 */
router.get(
  '/:gradeId',
  authorize([ROLES.ADMIN, ROLES.ADVISER, ROLES.TEACHER]),
  gradeController.getGradeById
);

/**
 * @route   POST /api/grades
 * @desc    Create new grade
 * @access  Admin, Teacher, Adviser
 */
router.post(
  '/',
  authorize([ROLES.ADMIN, ROLES.TEACHER, ROLES.ADVISER]),
  gradeController.createGrade
);

/**
 * @route   PUT /api/grades/:gradeId
 * @desc    Update grade
 * @access  Admin, Teacher, Adviser
 */
router.put(
  '/:gradeId',
  authorize([ROLES.ADMIN, ROLES.TEACHER, ROLES.ADVISER]),
  gradeController.updateGrade
);

/**
 * @route   DELETE /api/grades/:gradeId
 * @desc    Delete grade
 * @access  Admin
 */
router.delete('/:gradeId', isAdmin, gradeController.deleteGrade);

module.exports = router;