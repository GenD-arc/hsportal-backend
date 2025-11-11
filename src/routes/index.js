const express = require('express');
const router = express.Router();

// Import route modules
const authRoutes = require('./auth.routes');
const userRoutes = require('./user.routes');
const studentRoutes = require('./student.routes');
const sectionRoutes = require('./section.routes');
const subjectRoutes = require('./subject.routes');
const schoolYearRoutes = require('./schoolYear.routes');
const yearLevelRoutes = require('./yearLevel.routes');
const assignmentRoutes = require('./assignment.routes');
const gradingPeriodRoutes = require('./gradingPeriod.routes');
const gradeRoutes = require('./grade.routes');
const submissionRoutes = require('./submission.routes');
const achievementRoutes = require('./achievement.routes');
const reattemptRoutes = require('./reattempt.routes'); // Add this

// Health check
router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'API is healthy',
    timestamp: new Date().toISOString(),
  });
});

// Mount routes
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/students', studentRoutes);
router.use('/sections', sectionRoutes);
router.use('/subjects', subjectRoutes);
router.use('/school-years', schoolYearRoutes);
router.use('/year-levels', yearLevelRoutes);
router.use('/assignments', assignmentRoutes);
router.use('/grading-periods', gradingPeriodRoutes);
router.use('/grades', gradeRoutes);
router.use('/submissions', submissionRoutes);
router.use('/achievements', achievementRoutes);
router.use('/reattempts', reattemptRoutes); // Add this

module.exports = router;