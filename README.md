# High School Portal - Backend API

A comprehensive grade management and student information system for Philippine high schools, supporting both Junior High School (Grades 7-10) and Senior High School (Grades 11-12).

## 🚀 Features

### User Management
- **Multi-role System**: Student, Teacher, Adviser, Admin
- **Secure Authentication**: JWT-based authentication with bcrypt password hashing
- **Role-based Authorization**: Fine-grained access control

### Academic Structure
- **School Year Management**: Multiple school years with active/inactive status
- **Year Level Configuration**: JHS (Quarterly) and SHS (Semester) grading systems
- **Section Management**: Class groupings with capacity management
- **Subject Management**: Subject assignments to year levels and teachers
- **Teacher Assignment**: Flexible assignment of teachers to subjects and sections

### Grading System
- **Numeric Grading**: 0-100 scale with 75 as passing grade
- **Grading Periods**: Configurable quarters/semesters with input windows
- **Grade Entry**: Individual and bulk grade entry
- **Grade Submission**: Lock/unlock mechanism to prevent accidental changes
- **Reattempt Requests**: Teacher workflow for modifying locked grades

### Achievement Tracking
- **Automatic Calculation**: Based on quarterly/semester averages
- **Honor Recognition**:
  - 90-94: With Honors
  - 95-97: With High Honors
  - 98-100: With Highest Honors
- **Honor Roll**: System-wide honor roll generation
- **Achievement History**: Track student progress over time

### Additional Features
- **Section Capacity Management**: Max capacity tracking with current count
- **Strand Management**: SHS strand requirements (STEM, ABM, HUMSS, TVL, ICT)
- **Grade Statistics**: Section averages, pass/fail rates
- **Submission Tracking**: Monitor teacher submission status
- **Audit Trail**: Timestamps and activity tracking

---

## 📋 Prerequisites

- **Node.js**: v14 or higher
- **MySQL/MariaDB**: v5.7 or higher
- **npm**: v6 or higher

---

## 🛠️ Installation

### 1. Clone the repository
```bash
git clone <your-repository-url>
cd hsportal-backend
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment variables
Create a `.env` file in the root directory:
```env
# Server Configuration
NODE_ENV=development
PORT=5000

# Database Configuration
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=hsportal

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_change_in_production
JWT_EXPIRES_IN=7d

# CORS Configuration
CORS_ORIGIN=http://localhost:3000
```

### 4. Import database schema
Import the provided `hsportal.sql` file into your MySQL database:
```bash
mysql -u root -p hsportal < hsportal.sql
```

### 5. Start the server

**Development mode:**
```bash
npm run dev
```

**Production mode:**
```bash
npm start
```

The server will run on `http://localhost:5000`

---

## 📚 API Documentation

### Base URL
```
http://localhost:5000/api
```

### Authentication
Most endpoints require authentication. Include the JWT token in the Authorization header:
```
Authorization: Bearer <your_token>
```

---

## 🔐 Authentication Endpoints

### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "identifier": "admin001",
  "password": "password"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "user_id": "admin001",
      "email": "admin@hsportal.edu.ph",
      "role": "Admin"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### Get Profile
```http
GET /api/auth/me
Authorization: Bearer <token>
```

### Change Password
```http
PUT /api/auth/change-password
Authorization: Bearer <token>
Content-Type: application/json

{
  "oldPassword": "current_password",
  "newPassword": "new_password",
  "confirmPassword": "new_password"
}
```

---

## 👥 User Management Endpoints

### Get All Users
```http
GET /api/users
Authorization: Bearer <admin_token>
```

### Create User
```http
POST /api/users
Authorization: Bearer <admin_token>
Content-Type: application/json

{
  "role": "Student",
  "email": "student@example.com",
  "password": "password123",
  "fname": "John",
  "lname": "Doe",
  "gender": "Male",
  "yearlevel": "7",
  "status_enroll": "Enrolled"
}
```

---

## 🎓 Student Endpoints

### Get All Students
```http
GET /api/students
Authorization: Bearer <token>
```

### Get Student by ID
```http
GET /api/students/:userId
Authorization: Bearer <token>
```

### Get My Grades (Student)
```http
GET /api/grades/my-grades?school_year=2024-2025&period_id=1
Authorization: Bearer <student_token>
```

### Get My Achievements (Student)
```http
GET /api/achievements/my-achievements
Authorization: Bearer <student_token>
```

---

## 📝 Grade Management Endpoints

### Create Grade
```http
POST /api/grades
Authorization: Bearer <teacher_token>
Content-Type: application/json

{
  "user_id": "SID-001",
  "sub_code": "MATH7",
  "section_id": 1,
  "yearlevel": "7",
  "school_year": "2024-2025",
  "period_id": 1,
  "grading_period": "1st Quarter",
  "final_grade": 92
}
```

### Bulk Create Grades
```http
POST /api/grades/bulk
Authorization: Bearer <teacher_token>
Content-Type: application/json

{
  "period_id": 1,
  "grades": [
    {
      "user_id": "SID-001",
      "sub_code": "MATH7",
      "teacher_id": "TID-001",
      "section_id": 1,
      "yearlevel": "7",
      "school_year": "2024-2025",
      "grading_period": "1st Quarter",
      "final_grade": 95
    }
  ]
}
```

### Submit Grades (Lock)
```http
POST /api/submissions
Authorization: Bearer <teacher_token>
Content-Type: application/json

{
  "sub_code": "MATH7",
  "section_id": 1,
  "school_year": "2024-2025",
  "period_id": 1
}
```

---

## 🏆 Achievement Endpoints

### Calculate Achievement
```http
POST /api/achievements/calculate
Authorization: Bearer <teacher_token>
Content-Type: application/json

{
  "user_id": "SID-001",
  "school_year": "2024-2025",
  "yearlevel": "7",
  "period_id": 1,
  "grading_period": "1st Quarter"
}
```

### Get Honor Roll
```http
GET /api/achievements/honor-roll?school_year=2024-2025&grading_period=1st Quarter
Authorization: Bearer <token>
```

### Get Top Students
```http
GET /api/achievements/top-students?school_year=2024-2025&grading_period=1st Quarter&limit=10
Authorization: Bearer <token>
```

---

## 🔄 Reattempt Request Endpoints

### Create Request (Teacher)
```http
POST /api/reattempts
Authorization: Bearer <teacher_token>
Content-Type: application/json

{
  "sub_code": "MATH7",
  "subject_name": "Mathematics 7",
  "section_id": 1,
  "section_name": "Rose",
  "school_year": "2024-2025",
  "period_id": 1,
  "grading_period": "1st Quarter",
  "reason": "Need to correct a data entry error"
}
```

### Approve Request (Admin)
```http
PATCH /api/reattempts/:requestId/approve
Authorization: Bearer <admin_token>
Content-Type: application/json

{
  "expiration_hours": 24
}
```

### Complete Request (Teacher)
```http
PATCH /api/reattempts/:requestId/complete
Authorization: Bearer <teacher_token>
```

---

## 📊 Database Schema

### Key Tables

**tblusers**
- Main authentication table
- Stores user credentials and roles

**student_info, teacher_info, admin_info**
- Role-specific profile information

**section_info**
- Class sections with capacity management

**subject_info**
- Subject definitions by year level and school year

**subject_section_assignments**
- Links teachers, subjects, and sections

**grading_periods**
- Defines quarters/semesters with input windows

**grade_records**
- Individual student grades

**grade_submissions**
- Tracks grade submission and locking

**student_achievements**
- Calculated achievements and honors

**reattempt_requests**
- Grade modification request workflow

---

## 🎯 User Roles & Permissions

### Admin
- Full system access
- User management
- Academic structure setup
- Approve reattempt requests
- View all reports

### Adviser
- All teacher permissions
- Monitor advisee section
- View section-wide statistics

### Teacher
- View assigned subjects/sections
- Enter and submit grades
- Request grade modifications
- View own teaching grades

### Student
- View own grades
- View own achievements
- Check attendance (if implemented)

---

## 🔒 Security Features

- **Password Hashing**: bcrypt with 10 salt rounds
- **JWT Authentication**: Secure token-based auth
- **Role-based Authorization**: Middleware-enforced permissions
- **Input Validation**: Comprehensive request validation
- **SQL Injection Prevention**: Parameterized queries
- **Rate Limiting**: Protect against brute force attacks

---

## 🏗️ Project Structure
```
hsportal-backend/
├── src/
│   ├── config/           # Configuration files
│   ├── controllers/      # Request handlers
│   ├── middleware/       # Express middleware
│   ├── models/           # Database models
│   ├── routes/           # API routes
│   ├── services/         # Business logic
│   ├── utils/            # Utility functions
│   └── app.js            # Express app setup
├── logs/                 # Application logs
├── .env                  # Environment variables
├── .gitignore
├── package.json
└── server.js             # Entry point
```

---

## 🧪 Testing

### Test Admin Login
```bash
# Default admin credentials
User ID: admin001
Password: password
```

### Test Endpoints
Use Postman, Insomnia, or curl to test endpoints:
```bash
# Health check
curl http://localhost:5000/api/health

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"identifier":"admin001","password":"password"}'
```

---

## 📝 Grading System Rules

### Grade Scale
- **0-74**: Failed
- **75-89**: Passed
- **90-94**: With Honors
- **95-97**: With High Honors
- **98-100**: With Highest Honors

### Passing Grade
- Minimum passing grade: **75**

### Strand Requirements
- **JHS (Grades 7-10)**: No strand required
- **SHS (Grades 11-12)**: Must have strand (STEM, ABM, HUMSS, TVL, ICT)

### Grading Periods
- **JHS**: 4 Quarters per school year
- **SHS**: 2 Semesters per school year

---

## 🚨 Common Issues & Solutions

### Database Connection Error
```
Error: connect ECONNREFUSED 127.0.0.1:3306
```
**Solution**: Ensure MySQL/MariaDB is running and credentials in `.env` are correct.

### Port Already in Use
```
Error: listen EADDRINUSE: address already in use :::5000
```
**Solution**: Change `PORT` in `.env` or stop the process using port 5000.

### JWT Token Expired
```
{"success":false,"message":"Token expired"}
```
**Solution**: Login again to get a new token.

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

---

## 📄 License

This project is licensed under the ISC License.

---

## 👨‍💻 Author

Your Name

---

## 📞 Support

For support, email: support@hsportal.edu.ph

---

## 🎉 Acknowledgments

- Node.js community
- Express.js framework
- MySQL database
- All contributors

---

**Happy Coding! 🚀**