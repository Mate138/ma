# QuizIt Application with MySQL Backend

This is a full-stack quiz application with a React frontend and Node.js/Express backend connected to a MySQL database.

## Prerequisites

- Node.js (v14 or higher)
- MySQL Server
- npm or yarn

## Setup Instructions

### 1. Backend Setup

1. Navigate to the server directory:
   ```bash
   cd server
   ```

2. Install backend dependencies:
   ```bash
   npm install
   ```

3. Set up MySQL database:
   - Start your MySQL server
   - Create a database named `quizit_db`
   - Run the SQL commands in `db_init.sql` to create tables and add default data

4. Configure environment variables:
   - Copy `.env` file and update your database credentials if needed

5. Start the backend server:
   ```bash
   npm start
   ```
   The backend will run on `http://localhost:5000`

### 2. Frontend Setup

1. In a new terminal, navigate to the project root:
   ```bash
   cd ..
   ```

2. Install frontend dependencies (if not already installed):
   ```bash
   npm install
   ```

3. Start the frontend development server:
   ```bash
   npm start
   ```
   The application will run on `http://localhost:3000`

## Database Schema

The application uses the following tables:

1. `users` - Stores user accounts (teachers and students)
2. `quizzes` - Stores quiz information and questions
3. `submissions` - Stores quiz submissions and grades

## Features

- User authentication (login/register)
- Teachers can create and manage quizzes
- Students can take quizzes
- Automatic scoring for multiple-choice questions
- Manual grading for open-ended questions
- Data persistence using MySQL database

## API Endpoints

- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/quizzes` - Get all quizzes
- `GET /api/quizzes/teacher/:userId` - Get quizzes by teacher
- `POST /api/quizzes` - Create new quiz
- `PUT /api/quizzes/:id` - Update quiz
- `DELETE /api/quizzes/:id` - Delete quiz
- `GET /api/submissions` - Get all submissions
- `POST /api/submissions` - Submit quiz answers
- `PUT /api/submissions/:id` - Update submission grades
- `GET /api/setup` - Initialize database tables

## Notes

- Make sure both the backend server and MySQL database are running before starting the frontend
- Default login credentials: teacher1/1234, student1/1234
- All data is stored permanently in the MySQL database and persists across sessions