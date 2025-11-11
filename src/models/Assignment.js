const { pool } = require('../config/database');
const { NotFoundError, ConflictError, BadRequestError } = require('../utils/errorTypes');

class Assignment {
  /**
   * Find assignment by ID
   */
  static async findById(assignmentId) {
    try {
      const [rows] = await pool.query(
        `SELECT ssa.*, 
                s.sub_name, s.description as subject_description, s.units,
                sec.section_name, sec.current_count, sec.max_capacity,
                t.fname as teacher_fname, t.lname as teacher_lname,
                CONCAT(t.fname, ' ', t.lname) as teacher_name
         FROM subject_section_assignments ssa
         JOIN subject_info s ON ssa.sub_code = s.sub_code 
           AND ssa.yearlevel = s.yearlevel 
           AND ssa.school_year = s.school_year
         JOIN section_info sec ON ssa.section_id = sec.section_id
         JOIN teacher_info t ON ssa.teacher_id = t.user_id
         WHERE ssa.id = ?`,
        [assignmentId]
      );
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get all assignments with optional filters
   */
  static async findAll(filters = {}) {
    try {
      let query = `
        SELECT ssa.*, 
               s.sub_name, s.description as subject_description, s.units,
               sec.section_name, sec.current_count, sec.max_capacity,
               t.fname as teacher_fname, t.lname as teacher_lname,
               CONCAT(t.fname, ' ', t.lname) as teacher_name
        FROM subject_section_assignments ssa
        JOIN subject_info s ON ssa.sub_code = s.sub_code 
          AND ssa.yearlevel = s.yearlevel 
          AND ssa.school_year = s.school_year
        JOIN section_info sec ON ssa.section_id = sec.section_id
        JOIN teacher_info t ON ssa.teacher_id = t.user_id
        WHERE 1=1
      `;
      const params = [];

      // Apply filters
      if (filters.sub_code) {
        query += ' AND ssa.sub_code = ?';
        params.push(filters.sub_code);
      }

      if (filters.teacher_id) {
        query += ' AND ssa.teacher_id = ?';
        params.push(filters.teacher_id);
      }

      if (filters.section_id) {
        query += ' AND ssa.section_id = ?';
        params.push(filters.section_id);
      }

      if (filters.yearlevel) {
        query += ' AND ssa.yearlevel = ?';
        params.push(filters.yearlevel);
      }

      if (filters.school_year) {
        query += ' AND ssa.school_year = ?';
        params.push(filters.school_year);
      }

      // Order by year level, subject, section
      query += ' ORDER BY ssa.yearlevel, s.sub_name, sec.section_name';

      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get assignments by teacher
   */
  static async findByTeacher(teacherId, schoolYear = null) {
    try {
      let query = `
        SELECT ssa.*, 
               s.sub_name, s.description as subject_description, s.units,
               sec.section_name, sec.current_count, sec.max_capacity,
               t.fname as teacher_fname, t.lname as teacher_lname,
               CONCAT(t.fname, ' ', t.lname) as teacher_name
        FROM subject_section_assignments ssa
        JOIN subject_info s ON ssa.sub_code = s.sub_code 
          AND ssa.yearlevel = s.yearlevel 
          AND ssa.school_year = s.school_year
        JOIN section_info sec ON ssa.section_id = sec.section_id
        JOIN teacher_info t ON ssa.teacher_id = t.user_id
        WHERE ssa.teacher_id = ?
      `;
      const params = [teacherId];

      if (schoolYear) {
        query += ' AND ssa.school_year = ?';
        params.push(schoolYear);
      }

      query += ' ORDER BY ssa.yearlevel, s.sub_name, sec.section_name';

      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get assignments by section
   */
  static async findBySection(sectionId) {
    try {
      const [rows] = await pool.query(
        `SELECT ssa.*, 
                s.sub_name, s.description as subject_description, s.units,
                sec.section_name, sec.current_count, sec.max_capacity,
                t.fname as teacher_fname, t.lname as teacher_lname,
                CONCAT(t.fname, ' ', t.lname) as teacher_name
         FROM subject_section_assignments ssa
         JOIN subject_info s ON ssa.sub_code = s.sub_code 
           AND ssa.yearlevel = s.yearlevel 
           AND ssa.school_year = s.school_year
         JOIN section_info sec ON ssa.section_id = sec.section_id
         JOIN teacher_info t ON ssa.teacher_id = t.user_id
         WHERE ssa.section_id = ?
         ORDER BY s.sub_name`,
        [sectionId]
      );
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get assignments by subject
   */
  static async findBySubject(subCode, yearLevel, schoolYear) {
    try {
      const [rows] = await pool.query(
        `SELECT ssa.*, 
                s.sub_name, s.description as subject_description, s.units,
                sec.section_name, sec.current_count, sec.max_capacity,
                t.fname as teacher_fname, t.lname as teacher_lname,
                CONCAT(t.fname, ' ', t.lname) as teacher_name
         FROM subject_section_assignments ssa
         JOIN subject_info s ON ssa.sub_code = s.sub_code 
           AND ssa.yearlevel = s.yearlevel 
           AND ssa.school_year = s.school_year
         JOIN section_info sec ON ssa.section_id = sec.section_id
         JOIN teacher_info t ON ssa.teacher_id = t.user_id
         WHERE ssa.sub_code = ? AND ssa.yearlevel = ? AND ssa.school_year = ?
         ORDER BY sec.section_name`,
        [subCode, yearLevel, schoolYear]
      );
      return rows;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Create new assignment
   */
  static async create(assignmentData) {
    try {
      const { sub_code, teacher_id, section_id, yearlevel, school_year } = assignmentData;

      // Validate required fields
      if (!sub_code || !teacher_id || !section_id || !yearlevel || !school_year) {
        throw new BadRequestError('All fields are required');
      }

      // Check if subject exists
      const [subject] = await pool.query(
        'SELECT * FROM subject_info WHERE sub_code = ? AND yearlevel = ? AND school_year = ?',
        [sub_code, yearlevel, school_year]
      );

      if (subject.length === 0) {
        throw new NotFoundError('Subject not found for the specified year level and school year');
      }

      // Check if section exists
      const [section] = await pool.query('SELECT * FROM section_info WHERE section_id = ?', [
        section_id,
      ]);

      if (section.length === 0) {
        throw new NotFoundError('Section not found');
      }

      // Validate section year level matches subject year level
      if (section[0].yearlevel !== yearlevel) {
        throw new BadRequestError(
          `Section is for year level ${section[0].yearlevel}, but subject is for year level ${yearlevel}`
        );
      }

      // Check if teacher exists
      const [teacher] = await pool.query('SELECT * FROM teacher_info WHERE user_id = ?', [
        teacher_id,
      ]);

      if (teacher.length === 0) {
        throw new NotFoundError('Teacher not found');
      }

      // Check if assignment already exists (unique constraint)
      const [existing] = await pool.query(
        'SELECT id FROM subject_section_assignments WHERE sub_code = ? AND teacher_id = ? AND section_id = ? AND school_year = ?',
        [sub_code, teacher_id, section_id, school_year]
      );

      if (existing.length > 0) {
        throw new ConflictError('This assignment already exists');
      }

      // Insert assignment
      const [result] = await pool.query(
        `INSERT INTO subject_section_assignments 
         (sub_code, teacher_id, section_id, yearlevel, school_year)
         VALUES (?, ?, ?, ?, ?)`,
        [sub_code, teacher_id, section_id, yearlevel, school_year]
      );

      // Return created assignment
      return await this.findById(result.insertId);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Update assignment (change teacher)
   */
  static async update(assignmentId, updateData) {
    try {
      // Check if assignment exists
      const assignment = await this.findById(assignmentId);
      if (!assignment) {
        throw new NotFoundError('Assignment not found');
      }

      // Only teacher_id can be updated
      if (!updateData.teacher_id) {
        throw new BadRequestError('Teacher ID is required');
      }

      // Check if teacher exists
      const [teacher] = await pool.query('SELECT * FROM teacher_info WHERE user_id = ?', [
        updateData.teacher_id,
      ]);

      if (teacher.length === 0) {
        throw new NotFoundError('Teacher not found');
      }

      // Check if new assignment would be duplicate
      const [existing] = await pool.query(
        'SELECT id FROM subject_section_assignments WHERE sub_code = ? AND teacher_id = ? AND section_id = ? AND school_year = ? AND id != ?',
        [
          assignment.sub_code,
          updateData.teacher_id,
          assignment.section_id,
          assignment.school_year,
          assignmentId,
        ]
      );

      if (existing.length > 0) {
        throw new ConflictError('An assignment with this teacher already exists');
      }

      // Update assignment
      await pool.query('UPDATE subject_section_assignments SET teacher_id = ? WHERE id = ?', [
        updateData.teacher_id,
        assignmentId,
      ]);

      // Return updated assignment
      return await this.findById(assignmentId);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Delete assignment
   */
  static async delete(assignmentId) {
    try {
      const assignment = await this.findById(assignmentId);
      if (!assignment) {
        throw new NotFoundError('Assignment not found');
      }

      // Check if assignment has grades
      const [grades] = await pool.query(
        `SELECT COUNT(*) as count FROM grade_records 
         WHERE sub_code = ? AND section_id = ? AND school_year = ?`,
        [assignment.sub_code, assignment.section_id, assignment.school_year]
      );

      if (grades[0].count > 0) {
        throw new BadRequestError(
          'Cannot delete assignment with existing grade records. Please remove grades first.'
        );
      }

      // Delete assignment
      await pool.query('DELETE FROM subject_section_assignments WHERE id = ?', [assignmentId]);

      return true;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get teacher workload (count of assignments)
   */
  static async getTeacherWorkload(teacherId, schoolYear = null) {
    try {
      let query = `
        SELECT 
          COUNT(DISTINCT ssa.sub_code) as subject_count,
          COUNT(DISTINCT ssa.section_id) as section_count,
          COUNT(*) as total_assignments
        FROM subject_section_assignments ssa
        WHERE ssa.teacher_id = ?
      `;
      const params = [teacherId];

      if (schoolYear) {
        query += ' AND ssa.school_year = ?';
        params.push(schoolYear);
      }

      const [rows] = await pool.query(query, params);
      return rows[0];
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get section schedule (all subjects and teachers)
   */
  static async getSectionSchedule(sectionId) {
    try {
      const assignments = await this.findBySection(sectionId);

      // Get section info
      const [section] = await pool.query('SELECT * FROM section_info WHERE section_id = ?', [
        sectionId,
      ]);

      return {
        section: section[0],
        assignments,
        total_subjects: assignments.length,
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get total assignment count
   */
  static async getTotalCount(filters = {}) {
    try {
      let query = 'SELECT COUNT(*) as count FROM subject_section_assignments WHERE 1=1';
      const params = [];

      if (filters.teacher_id) {
        query += ' AND teacher_id = ?';
        params.push(filters.teacher_id);
      }

      if (filters.school_year) {
        query += ' AND school_year = ?';
        params.push(filters.school_year);
      }

      if (filters.yearlevel) {
        query += ' AND yearlevel = ?';
        params.push(filters.yearlevel);
      }

      const [rows] = await pool.query(query, params);
      return rows[0].count;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Bulk create assignments (assign one subject to multiple sections with same teacher)
   */
  static async bulkCreate(subCode, yearLevel, schoolYear, teacherId, sectionIds) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const createdAssignments = [];

      for (const sectionId of sectionIds) {
        // Check if assignment already exists
        const [existing] = await connection.query(
          'SELECT id FROM subject_section_assignments WHERE sub_code = ? AND teacher_id = ? AND section_id = ? AND school_year = ?',
          [subCode, teacherId, sectionId, schoolYear]
        );

        if (existing.length === 0) {
          // Insert assignment
          const [result] = await connection.query(
            `INSERT INTO subject_section_assignments 
             (sub_code, teacher_id, section_id, yearlevel, school_year)
             VALUES (?, ?, ?, ?, ?)`,
            [subCode, teacherId, sectionId, yearLevel, schoolYear]
          );

          createdAssignments.push(result.insertId);
        }
      }

      await connection.commit();

      // Return all created assignments
      const assignments = [];
      for (const id of createdAssignments) {
        assignments.push(await this.findById(id));
      }

      return assignments;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
}

module.exports = Assignment;