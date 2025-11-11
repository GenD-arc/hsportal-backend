const Grade = require('../models/Grade');
const { PASSING_GRADE } = require('../config/constants');

class GradeCalculationService {
  /**
   * Calculate remarks based on grade
   */
  static calculateRemarks(grade) {
    if (grade === null || grade === undefined) {
      return null;
    }
    return grade >= PASSING_GRADE ? 'Passed' : 'Failed';
  }

  /**
   * Validate grade value
   */
  static validateGrade(grade) {
    if (grade === null || grade === undefined) {
      return { valid: true };
    }

    if (typeof grade !== 'number') {
      return { valid: false, message: 'Grade must be a number' };
    }

    if (grade < 0 || grade > 100) {
      return { valid: false, message: 'Grade must be between 0 and 100' };
    }

    return { valid: true };
  }

  /**
   * Calculate student's general average for a grading period
   */
  static async calculateStudentAverage(userId, periodId, schoolYear) {
    try {
      const result = await Grade.getStudentAverage(userId, periodId, schoolYear);
      return result;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Calculate section average for a subject
   */
  static async calculateSectionAverage(sectionId, subCode, periodId) {
    try {
      const result = await Grade.getSectionAverage(sectionId, subCode, periodId);
      return result;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Determine achievement based on quarterly average
   * 90-94: With Honors
   * 95-97: With High Honors
   * 98-100: With Highest Honors
   */
  static determineAchievement(average) {
    if (average === null || average === undefined) {
      return '----';
    }

    if (average >= 98 && average <= 100) {
      return 'With Highest Honors';
    } else if (average >= 95 && average < 98) {
      return 'With High Honors';
    } else if (average >= 90 && average < 95) {
      return 'With Honors';
    } else if (average >= PASSING_GRADE) {
      return 'Passed';
    } else {
      return 'Failed';
    }
  }

  /**
   * Get grade statistics for a section
   */
  static async getSectionStatistics(sectionId, subCode, periodId) {
    try {
      const average = await Grade.getSectionAverage(sectionId, subCode, periodId);
      const passFailCount = await Grade.getSectionPassFailCount(sectionId, subCode, periodId);

      return {
        average: average.average,
        student_count: average.student_count,
        passed: passFailCount.passed || 0,
        failed: passFailCount.failed || 0,
        total: passFailCount.total || 0,
        passing_rate:
          passFailCount.total > 0
            ? parseFloat(((passFailCount.passed / passFailCount.total) * 100).toFixed(2))
            : 0,
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Calculate weighted average (if implementing grade components in the future)
   */
  static calculateWeightedAverage(components) {
    if (!components || components.length === 0) {
      return null;
    }

    let totalWeight = 0;
    let weightedSum = 0;

    for (const component of components) {
      if (component.grade !== null && component.grade !== undefined) {
        weightedSum += component.grade * component.weight;
        totalWeight += component.weight;
      }
    }

    if (totalWeight === 0) {
      return null;
    }

    return parseFloat((weightedSum / totalWeight).toFixed(2));
  }

  /**
   * Round grade to specified decimal places
   */
  static roundGrade(grade, decimals = 2) {
    if (grade === null || grade === undefined) {
      return null;
    }
    return parseFloat(grade.toFixed(decimals));
  }

  /**
   * Check if grade is passing
   */
  static isPassing(grade) {
    if (grade === null || grade === undefined) {
      return false;
    }
    return grade >= PASSING_GRADE;
  }

  /**
   * Get achievement level for display purposes
   * Returns the achievement category without "With" prefix for easier filtering
   */
  static getAchievementLevel(average) {
    if (average === null || average === undefined) {
      return null;
    }

    if (average >= 98 && average <= 100) {
      return 'Highest Honors';
    } else if (average >= 95 && average < 98) {
      return 'High Honors';
    } else if (average >= 90 && average < 95) {
      return 'Honors';
    } else if (average >= PASSING_GRADE) {
      return 'Passed';
    } else {
      return 'Failed';
    }
  }

  /**
   * Validate bulk grades
   */
  static validateBulkGrades(grades) {
    const errors = [];

    for (let i = 0; i < grades.length; i++) {
      const grade = grades[i];

      if (!grade.user_id) {
        errors.push({ index: i, field: 'user_id', message: 'Student ID is required' });
      }

      if (grade.final_grade !== null && grade.final_grade !== undefined) {
        const validation = this.validateGrade(grade.final_grade);
        if (!validation.valid) {
          errors.push({ index: i, field: 'final_grade', message: validation.message });
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Get grade range description
   */
  static getGradeDescription(grade) {
    if (grade === null || grade === undefined) {
      return 'No grade';
    }

    if (grade >= 98) return 'Outstanding';
    if (grade >= 95) return 'Excellent';
    if (grade >= 90) return 'Very Good';
    if (grade >= 85) return 'Good';
    if (grade >= 80) return 'Satisfactory';
    if (grade >= 75) return 'Fair';
    return 'Needs Improvement';
  }

  /**
   * Check if student qualifies for honors
   */
  static qualifiesForHonors(average) {
    if (average === null || average === undefined) {
      return false;
    }
    return average >= 90;
  }
}

module.exports = GradeCalculationService;