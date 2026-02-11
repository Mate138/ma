const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// MySQL Connection
const db = mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'password',
  database: process.env.DB_NAME || 'quizit_db'
});

db.connect((err) => {
  if (err) {
    console.error('Database connection failed:', err);
    return;
  }
  console.log('Connected to MySQL database');
});

// JWT Secret
const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret_key_here';

// Routes

// User Registration
app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, password, role } = req.body;

    // Check if user already exists
    const checkQuery = 'SELECT * FROM users WHERE username = ?';
    db.query(checkQuery, [username], async (err, results) => {
      if (err) {
        return res.status(500).json({ message: 'Database error' });
      }

      if (results.length > 0) {
        return res.status(400).json({ message: 'Username already exists' });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Insert new user
      const insertQuery = 'INSERT INTO users (username, password, role) VALUES (?, ?, ?)';
      db.query(insertQuery, [username, hashedPassword, role], (err, result) => {
        if (err) {
          return res.status(500).json({ message: 'Error creating user' });
        }

        // Return user without password
        const user = {
          id: result.insertId,
          username,
          role
        };

        res.status(201).json({
          message: 'User created successfully',
          user
        });
      });
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// User Login
app.post('/api/auth/login', (req, res) => {
  try {
    const { username, password } = req.body;

    const query = 'SELECT * FROM users WHERE username = ?';
    db.query(query, [username], async (err, results) => {
      if (err) {
        return res.status(500).json({ message: 'Database error' });
      }

      if (results.length === 0) {
        return res.status(400).json({ message: 'Invalid credentials' });
      }

      const user = results[0];
      const isMatch = await bcrypt.compare(password, user.password);

      if (!isMatch) {
        return res.status(400).json({ message: 'Invalid credentials' });
      }

      // Create JWT token
      const token = jwt.sign(
        { userId: user.id, username: user.username, role: user.role },
        JWT_SECRET,
        { expiresIn: '24h' }
      );

      // Return user info without password
      const userInfo = {
        id: user.id,
        username: user.username,
        role: user.role
      };

      res.json({
        message: 'Login successful',
        token,
        user: userInfo
      });
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all quizzes
app.get('/api/quizzes', (req, res) => {
  const query = `
    SELECT q.*, u.username as createdBy 
    FROM quizzes q 
    LEFT JOIN users u ON q.created_by = u.id 
    ORDER BY q.created_at DESC
  `;
  
  db.query(query, (err, results) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }

    // Parse questions field from JSON string
    const quizzes = results.map(quiz => ({
      ...quiz,
      questions: JSON.parse(quiz.questions || '[]'),
      timeLimit: quiz.time_limit
    }));

    res.json(quizzes);
  });
});

// Get quizzes by teacher
app.get('/api/quizzes/teacher/:userId', (req, res) => {
  const { userId } = req.params;
  const query = `
    SELECT q.*, u.username as createdBy 
    FROM quizzes q 
    LEFT JOIN users u ON q.created_by = u.id 
    WHERE q.created_by = ?
    ORDER BY q.created_at DESC
  `;
  
  db.query(query, [userId], (err, results) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }

    // Parse questions field from JSON string
    const quizzes = results.map(quiz => ({
      ...quiz,
      questions: JSON.parse(quiz.questions || '[]'),
      timeLimit: quiz.time_limit
    }));

    res.json(quizzes);
  });
});

// Create quiz
app.post('/api/quizzes', (req, res) => {
  try {
    const { title, description, questions, timeLimit, createdBy } = req.body;

    const insertQuery = `
      INSERT INTO quizzes (title, description, questions, time_limit, created_by) 
      VALUES (?, ?, ?, ?, ?)
    `;

    db.query(
      insertQuery, 
      [title, description, JSON.stringify(questions), timeLimit, createdBy], 
      (err, result) => {
        if (err) {
          return res.status(500).json({ message: 'Error creating quiz' });
        }

        res.status(201).json({
          id: result.insertId,
          title,
          description,
          questions,
          timeLimit,
          createdBy,
          message: 'Quiz created successfully'
        });
      }
    );
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Update quiz
app.put('/api/quizzes/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, questions, timeLimit } = req.body;

    const updateQuery = `
      UPDATE quizzes 
      SET title = ?, description = ?, questions = ?, time_limit = ?
      WHERE id = ?
    `;

    db.query(
      updateQuery,
      [title, description, JSON.stringify(questions), timeLimit, id],
      (err, result) => {
        if (err) {
          return res.status(500).json({ message: 'Error updating quiz' });
        }

        if (result.affectedRows === 0) {
          return res.status(404).json({ message: 'Quiz not found' });
        }

        res.json({ message: 'Quiz updated successfully' });
      }
    );
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete quiz
app.delete('/api/quizzes/:id', (req, res) => {
  const { id } = req.params;

  const deleteQuery = 'DELETE FROM quizzes WHERE id = ?';
  db.query(deleteQuery, [id], (err, result) => {
    if (err) {
      return res.status(500).json({ message: 'Error deleting quiz' });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Quiz not found' });
    }

    res.json({ message: 'Quiz deleted successfully' });
  });
});

// Get all submissions
app.get('/api/submissions', (req, res) => {
  const query = `
    SELECT s.*, q.title as quizTitle, u.username as studentUsername
    FROM submissions s
    LEFT JOIN quizzes q ON s.quiz_id = q.id
    LEFT JOIN users u ON s.student_id = u.id
    ORDER BY s.submitted_at DESC
  `;

  db.query(query, (err, results) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }

    // Parse answers field from JSON string
    const submissions = results.map(submission => ({
      ...submission,
      answers: JSON.parse(submission.answers || '[]')
    }));

    res.json(submissions);
  });
});

// Get submissions by quiz
app.get('/api/submissions/quiz/:quizId', (req, res) => {
  const { quizId } = req.params;
  const query = `
    SELECT s.*, q.title as quizTitle, u.username as studentUsername
    FROM submissions s
    LEFT JOIN quizzes q ON s.quiz_id = q.id
    LEFT JOIN users u ON s.student_id = u.id
    WHERE s.quiz_id = ?
    ORDER BY s.submitted_at DESC
  `;

  db.query(query, [quizId], (err, results) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }

    // Parse answers field from JSON string
    const submissions = results.map(submission => ({
      ...submission,
      answers: JSON.parse(submission.answers || '[]')
    }));

    res.json(submissions);
  });
});

// Get submissions by student
app.get('/api/submissions/student/:studentId', (req, res) => {
  const { studentId } = req.params;
  const query = `
    SELECT s.*, q.title as quizTitle, u.username as studentUsername
    FROM submissions s
    LEFT JOIN quizzes q ON s.quiz_id = q.id
    LEFT JOIN users u ON s.student_id = u.id
    WHERE s.student_id = ?
    ORDER BY s.submitted_at DESC
  `;

  db.query(query, [studentId], (err, results) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }

    // Parse answers field from JSON string
    const submissions = results.map(submission => ({
      ...submission,
      answers: JSON.parse(submission.answers || '[]')
    }));

    res.json(submissions);
  });
});

// Submit quiz
app.post('/api/submissions', (req, res) => {
  try {
    const { quizId, studentId, answers, score } = req.body;

    const insertQuery = `
      INSERT INTO submissions (quiz_id, student_id, answers, score) 
      VALUES (?, ?, ?, ?)
    `;

    db.query(
      insertQuery,
      [quizId, studentId, JSON.stringify(answers), score],
      (err, result) => {
        if (err) {
          return res.status(500).json({ message: 'Error submitting quiz' });
        }

        res.status(201).json({
          id: result.insertId,
          quizId,
          studentId,
          answers,
          score,
          message: 'Quiz submitted successfully'
        });
      }
    );
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Update submission grade
app.put('/api/submissions/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { answers, score, graded } = req.body;

    const updateQuery = `
      UPDATE submissions 
      SET answers = ?, score = ?, graded = ?
      WHERE id = ?
    `;

    db.query(
      updateQuery,
      [JSON.stringify(answers), score, graded, id],
      (err, result) => {
        if (err) {
          return res.status(500).json({ message: 'Error updating submission' });
        }

        if (result.affectedRows === 0) {
          return res.status(404).json({ message: 'Submission not found' });
        }

        res.json({ message: 'Submission updated successfully' });
      }
    );
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Database setup route (for initialization)
app.get('/api/setup', (req, res) => {
  const createUserTable = `
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      username VARCHAR(255) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      role ENUM('student', 'teacher') NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `;

  const createQuizzesTable = `
    CREATE TABLE IF NOT EXISTS quizzes (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      description TEXT,
      questions JSON NOT NULL,
      time_limit INT DEFAULT 30,
      created_by INT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id)
    )
  `;

  const createSubmissionsTable = `
    CREATE TABLE IF NOT EXISTS submissions (
      id INT AUTO_INCREMENT PRIMARY KEY,
      quiz_id INT NOT NULL,
      student_id INT NOT NULL,
      answers JSON NOT NULL,
      score INT DEFAULT 0,
      graded BOOLEAN DEFAULT FALSE,
      submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (quiz_id) REFERENCES quizzes(id),
      FOREIGN KEY (student_id) REFERENCES users(id)
    )
  `;

  db.query(createUserTable, (err) => {
    if (err) {
      return res.status(500).json({ message: 'Error creating users table' });
    }

    db.query(createQuizzesTable, (err) => {
      if (err) {
        return res.status(500).json({ message: 'Error creating quizzes table' });
      }

      db.query(createSubmissionsTable, (err) => {
        if (err) {
          return res.status(500).json({ message: 'Error creating submissions table' });
        }

        res.json({ message: 'Database tables created successfully' });
      });
    });
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});