# API Endpoints Quick Reference

Base URL: `http://localhost:5000/api`

## Authentication
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/auth/login` | Login user | Public |
| POST | `/auth/logout` | Logout user | Private |
| GET | `/auth/me` | Get current user | Private |
| PUT | `/auth/change-password` | Change password | Private |
| POST | `/auth/refresh` | Refresh token | Private |

## Users
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/users` | Get all users | Admin |
| GET | `/users/:userId` | Get user by ID | Admin |
| POST | `/users` | Create user | Admin |
| PUT | `/users/:userId` | Update user | Admin |
| DELETE | `/users/:userId` | Delete user | Admin |
| GET | `/users/stats` | Get user statistics | Admin |

## Students
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/students` | Get all students | Teacher+ |
| GET | `/students/:userId` | Get student by ID | Teacher+ |
| GET | `/students/me` | Get own profile | Student |
| GET | `/students/year-level/:yearLevel` | Get by year level | Teacher+ |
| GET | `/students/section/:sectionId` | Get by section | Teacher+ |
| POST | `/students` | Create student | Admin |
| PUT | `/students/:userId` | Update student | Admin |
| DELETE | `/students/:userId` | Delete student | Admin |

## Sections
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/sections` | Get all sections | Teacher+ |
| GET | `/sections/:sectionId` | Get section by ID | Teacher+ |
| GET | `/sections/:sectionId/students` | Get section students | Teacher+ |
| GET | `/sections/my-sections` | Get own sections | Adviser |
| POST | `/sections` | Create section | Admin |
| PUT | `/sections/:sectionId` | Update section | Admin |
| DELETE | `/sections/:sectionId` | Delete section | Admin |

## Subjects
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/subjects` | Get all subjects | Teacher+ |
| GET | `/subjects/:subCode/:yearLevel/:schoolYear` | Get by ID | Teacher+ |
| GET | `/subjects/my-subjects` | Get own subjects | Teacher |
| POST | `/subjects` | Create subject | Admin |
| PUT | `/subjects/:subCode/:yearLevel/:schoolYear` | Update subject | Admin |
| DELETE | `/subjects/:subCode/:yearLevel/:schoolYear` | Delete subject | Admin |

## Assignments
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/assignments` | Get all assignments | Teacher+ |
| GET | `/assignments/:assignmentId` | Get by ID | Teacher+ |
| GET | `/assignments/my-assignments` | Get own assignments | Teacher |
| GET | `/assignments/section/:sectionId/schedule` | Get section schedule | Teacher+ |
| POST | `/assignments` | Create assignment | Admin |
| POST | `/assignments/bulk` | Bulk create | Admin |
| DELETE | `/assignments/:assignmentId` | Delete assignment | Admin |

## Grading Periods
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/grading-periods` | Get all periods | Teacher+ |
| GET | `/grading-periods/:periodId` | Get by ID | Teacher+ |
| GET | `/grading-periods/open` | Get open periods | Teacher+ |
| POST | `/grading-periods` | Create period | Admin |
| PATCH | `/grading-periods/:periodId/open` | Open period | Admin |
| PATCH | `/grading-periods/:periodId/close` | Close period | Admin |

## Grades
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/grades` | Get all grades | Teacher+ |
| GET | `/grades/:gradeId` | Get by ID | Teacher+ |
| GET | `/grades/my-grades` | Get own grades | Student |
| GET | `/grades/my-teaching-grades` | Get teaching grades | Teacher |
| GET | `/grades/student/:userId` | Get student grades | Teacher+ |
| POST | `/grades` | Create grade | Teacher |
| POST | `/grades/bulk` | Bulk create grades | Teacher |
| PUT | `/grades/:gradeId` | Update grade | Teacher |
| DELETE | `/grades/:gradeId` | Delete grade | Admin |

## Submissions
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/submissions` | Get all submissions | Adviser+ |
| GET | `/submissions/my-submissions` | Get own submissions | Teacher |
| GET | `/submissions/pending` | Get pending | Admin |
| POST | `/submissions` | Submit grades | Teacher |
| PATCH | `/submissions/:submissionId/lock` | Lock submission | Admin |
| PATCH | `/submissions/:submissionId/unlock` | Unlock submission | Admin |

## Achievements
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/achievements` | Get all achievements | Teacher+ |
| GET | `/achievements/my-achievements` | Get own achievements | Student |
| GET | `/achievements/honor-roll` | Get honor roll | All |
| GET | `/achievements/top-students` | Get top students | All |
| POST | `/achievements/calculate` | Calculate achievement | Teacher+ |
| POST | `/achievements/calculate-bulk` | Bulk calculate | Admin |

## Reattempt Requests
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/reattempts` | Get all requests | Adviser+ |
| GET | `/reattempts/my-requests` | Get own requests | Teacher |
| GET | `/reattempts/pending` | Get pending | Admin |
| POST | `/reattempts` | Create request | Teacher |
| PATCH | `/reattempts/:requestId/approve` | Approve request | Admin |
| PATCH | `/reattempts/:requestId/reject` | Reject request | Admin |
| PATCH | `/reattempts/:requestId/complete` | Complete request | Teacher |
| DELETE | `/reattempts/:requestId/cancel` | Cancel request | Teacher |

## School Years
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/school-years` | Get all school years | Teacher+ |
| GET | `/school-years/active` | Get active year | All |
| POST | `/school-years` | Create school year | Admin |
| PATCH | `/school-years/:schoolYear/set-active` | Set active | Admin |

## Year Levels
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/year-levels` | Get all year levels | All |
| GET | `/year-levels/jhs` | Get JHS levels | All |
| GET | `/year-levels/shs` | Get SHS levels | All |

---

**Legend:**
- **Public**: No authentication required
- **All**: Any authenticated user
- **Student**: Student role
- **Teacher**: Teacher or Adviser role
- **Teacher+**: Teacher, Adviser, or Admin
- **Adviser+**: Adviser or Admin
- **Admin**: Admin role only