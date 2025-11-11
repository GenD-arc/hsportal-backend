const { pool } = require('../config/database');
const { NotFoundError } = require('../utils/errorTypes');

class YearLevel {
  /**
   * Find year level by yearlevel string
   */
  static async findById(yearlevel) {
    try {
      const [rows] = await pool.query('SELECT * FROM year_levels WHERE yearlevel = ?', [yearlevel]);
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get all year levels
   */
  static async findAll(filters = {}) {
    try {
      let query = 'SELECT * FROM year_levels WHERE 1=1';
      const params = [];

      // Apply filters
      if (filters.level_category) {
        query += ' AND level_category = ?';
        params.push(filters.level_category);
      }

      if (filters.grading_system) {
        query += ' AND grading_system = ?';
        params.push(filters.grading_system);
      }

      // Order by level number
      query += ' ORDER BY level_number';

      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get year levels by category (JHS or SHS)
   */
  static async findByCategory(category) {
    try {
      const [rows] = await pool.query(
        'SELECT * FROM year_levels WHERE level_category = ? ORDER BY level_number',
        [category]
      );
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get JHS year levels (Grades 7-10)
   */
  static async getJHS() {
    try {
      return await this.findByCategory('JHS');
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get SHS year levels (Grades 11-12)
   */
  static async getSHS() {
    try {
      return await this.findByCategory('SHS');
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get year levels by grading system
   */
  static async findByGradingSystem(gradingSystem) {
    try {
      const [rows] = await pool.query(
        'SELECT * FROM year_levels WHERE grading_system = ? ORDER BY level_number',
        [gradingSystem]
      );
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get total count
   */
  static async getTotalCount() {
    try {
      const [rows] = await pool.query('SELECT COUNT(*) as count FROM year_levels');
      return rows[0].count;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get year level with statistics
   */
  static async getWithStats(yearlevel) {
    try {
      const yearLevel = await this.findById(yearlevel);
      if (!yearLevel) {
        throw new NotFoundError('Year level not found');
      }

      // Get student count
      const [students] = await pool.query(
        'SELECT COUNT(*) as count FROM student_info WHERE yearlevel = ? AND status_enroll = ?',
        [yearlevel, 'Enrolled']
      );

      // Get section count
      const [sections] = await pool.query(
        'SELECT COUNT(*) as count FROM section_info WHERE yearlevel = ?',
        [yearlevel]
      );

      // Get subject count
      const [subjects] = await pool.query(
        'SELECT COUNT(*) as count FROM subject_info WHERE yearlevel = ?',
        [yearlevel]
      );

      return {
        ...yearLevel,
        stats: {
          students: students[0].count,
          sections: sections[0].count,
          subjects: subjects[0].count,
        },
      };
    } catch (error) {
      throw error;
    }
  }
}

module.exports = YearLevel;