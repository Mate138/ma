import React, { useState, useEffect } from 'react';
import StudentSubmissions from './StudentSubmissions';
import './TeacherDashboard.css';

const TeacherDashboard = ({ onLogout, username }) => {
  const [quizzes, setQuizzes] = useState([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showSubmissions, setShowSubmissions] = useState(false);
  const [newQuiz, setNewQuiz] = useState({
    title: '',
    description: '',
    questions: [],
    timeLimit: 30
  });
  const [currentQuestion, setCurrentQuestion] = useState({
    type: 'multiple-choice',
    question: '',
    options: ['', '', '', ''],
    correctAnswer: 0,
    sampleAnswer: ''
  });

  // Load quizzes from backend for this teacher
  useEffect(() => {
    const loadTeacherQuizzes = async () => {
      try {
        // Assuming we can get the user ID from somewhere or fetch user details
        // For now, we'll fetch all quizzes and filter by username
        const response = await fetch('http://localhost:5000/api/quizzes');
        if (response.ok) {
          const allQuizzes = await response.json();
          // Filter quizzes to show only those created by the current teacher
          const teacherQuizzes = allQuizzes.filter(quiz => quiz.createdBy === username);
          setQuizzes(teacherQuizzes);
        }
      } catch (error) {
        console.error('Error loading quizzes:', error);
      }
    };

    loadTeacherQuizzes();
  }, [username]);

  // Save quizzes to backend
  const saveQuizzes = async (updatedQuizzes) => {
    try {
      for (const quiz of updatedQuizzes) {
        // Update existing quiz
        await fetch(`http://localhost:5000/api/quizzes/${quiz.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            title: quiz.title,
            description: quiz.description,
            questions: quiz.questions,
            timeLimit: quiz.timeLimit
          }),
        });
      }
      // Refresh the quizzes list
      const response = await fetch('http://localhost:5000/api/quizzes');
      if (response.ok) {
        const allQuizzes = await response.json();
        const teacherQuizzes = allQuizzes.filter(quiz => quiz.createdBy === username);
        setQuizzes(teacherQuizzes);
      }
    } catch (error) {
      console.error('Error saving quizzes:', error);
    }
  };

  const addQuestion = () => {
    if (!currentQuestion.question.trim()) {
      alert('Please enter a question');
      return;
    }

    if (currentQuestion.type === 'multiple-choice') {
      const validOptions = currentQuestion.options.filter(opt => opt.trim() !== '');
      if (validOptions.length < 2) {
        alert('Please provide at least 2 options');
        return;
      }
    }

    const questionToAdd = {
      id: newQuiz.questions.length,
      ...currentQuestion
    };

    setNewQuiz({
      ...newQuiz,
      questions: [...newQuiz.questions, questionToAdd]
    });

    // Reset current question
    setCurrentQuestion({
      type: 'multiple-choice',
      question: '',
      options: ['', '', '', ''],
      correctAnswer: 0,
      sampleAnswer: ''
    });
  };

  const removeQuestion = (index) => {
    const updated = newQuiz.questions.filter((_, i) => i !== index);
    setNewQuiz({ ...newQuiz, questions: updated });
  };

  const saveQuiz = async () => {
    if (!newQuiz.title.trim()) {
      alert('Please enter a quiz title');
      return;
    }

    if (newQuiz.questions.length === 0) {
      alert('Please add at least one question');
      return;
    }

    // Create new quiz via API
    try {
      // We need to find the user ID by username first
      // For simplicity, we'll assume the user ID is passed or available
      // In a real app, you'd have the authenticated user's ID
      const response = await fetch('http://localhost:5000/api/quizzes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: newQuiz.title,
          description: newQuiz.description,
          questions: newQuiz.questions,
          timeLimit: newQuiz.timeLimit,
          createdBy: username // This would be the user ID in a real implementation
        }),
      });

      if (response.ok) {
        alert('Quiz created successfully!');
        // Reset form
        setNewQuiz({ title: '', description: '', questions: [], timeLimit: 30 });
        setShowCreateForm(false);
        
        // Reload quizzes
        const quizzesResponse = await fetch('http://localhost:5000/api/quizzes');
        if (quizzesResponse.ok) {
          const allQuizzes = await quizzesResponse.json();
          const teacherQuizzes = allQuizzes.filter(quiz => quiz.createdBy === username);
          setQuizzes(teacherQuizzes);
        }
      } else {
        alert('Error creating quiz');
      }
    } catch (error) {
      console.error('Error creating quiz:', error);
      alert('Error creating quiz');
    }
  };

  const deleteQuiz = async (quizId) => {
    if (window.confirm('Are you sure you want to delete this quiz?')) {
      try {
        const response = await fetch(`http://localhost:5000/api/quizzes/${quizId}`, {
          method: 'DELETE',
        });

        if (response.ok) {
          // Reload quizzes
          const quizzesResponse = await fetch('http://localhost:5000/api/quizzes');
          if (quizzesResponse.ok) {
            const allQuizzes = await quizzesResponse.json();
            const teacherQuizzes = allQuizzes.filter(quiz => quiz.createdBy === username);
            setQuizzes(teacherQuizzes);
          }
        } else {
          alert('Error deleting quiz');
        }
      } catch (error) {
        console.error('Error deleting quiz:', error);
        alert('Error deleting quiz');
      }
    }
  };

  // Show submissions view
  if (showSubmissions) {
    return <StudentSubmissions onBack={() => setShowSubmissions(false)} />;
  }

  return (
    <div className="teacher-dashboard">
      <div className="dashboard-header">
        <div>
          <h1>მასწავლებლის დაფა</h1>
          <p>კეთილი იყოს თქვენი მობრძანება, {username}! 👨‍🏫</p>
        </div>
        <button onClick={onLogout} className="logout-button">გასვლა</button>
      </div>

      <div className="dashboard-actions">
        <button 
          onClick={() => setShowCreateForm(!showCreateForm)} 
          className="create-quiz-button"
        >
          {showCreateForm ? '← კვიზებზე დაბრუნება' : '+ ახალი კვიზის შექმნა'}
        </button>
        <button 
          onClick={() => setShowSubmissions(true)} 
          className="submissions-button"
        >
          📋 სტუდენტების გადაცემების ნახვა
        </button>
      </div>

      {showCreateForm ? (
        <div className="quiz-creator">
          <div className="creator-section">
            <h2>კვიზის ინფორმაცია</h2>
            <input
              type="text"
              placeholder="კვიზის სათაური"
              value={newQuiz.title}
              onChange={(e) => setNewQuiz({ ...newQuiz, title: e.target.value })}
              className="quiz-input"
            />
            <textarea
              placeholder="კვიზის აღწერა"
              value={newQuiz.description}
              onChange={(e) => setNewQuiz({ ...newQuiz, description: e.target.value })}
              className="quiz-textarea"
              rows="3"
            />
            <div className="time-limit-section">
              <label htmlFor="timeLimit"><strong>დროის ლიმიტი (წუთებში):</strong></label>
              <input
                id="timeLimit"
                type="number"
                min="1"
                max="180"
                placeholder="დრო წუთებში"
                value={newQuiz.timeLimit}
                onChange={(e) => setNewQuiz({ ...newQuiz, timeLimit: parseInt(e.target.value) || 30 })}
                className="time-limit-input"
              />
            </div>
          </div>

          <div className="creator-section">
            <h2>კითხვის დამატება</h2>
            <div className="question-type-selector">
              <label>
                <input
                  type="radio"
                  value="multiple-choice"
                  checked={currentQuestion.type === 'multiple-choice'}
                  onChange={(e) => setCurrentQuestion({ ...currentQuestion, type: e.target.value })}
                />
                ამოცანა არჩევანით
              </label>
              <label>
                <input
                  type="radio"
                  value="open-ended"
                  checked={currentQuestion.type === 'open-ended'}
                  onChange={(e) => setCurrentQuestion({ ...currentQuestion, type: e.target.value })}
                />
                ღია ტიპის
              </label>
            </div>

            <textarea
              placeholder="შეიყვანეთ თქვენი კითხვა"
              value={currentQuestion.question}
              onChange={(e) => setCurrentQuestion({ ...currentQuestion, question: e.target.value })}
              className="quiz-textarea"
              rows="2"
            />

            {currentQuestion.type === 'multiple-choice' ? (
              <div className="options-container">
                <p className="label">ვარიანტები:</p>
                {currentQuestion.options.map((option, idx) => (
                  <div key={idx} className="option-input-group">
                    <input
                      type="text"
                      placeholder={`ვარიანტი ${idx + 1}`}
                      value={option}
                      onChange={(e) => {
                        const newOptions = [...currentQuestion.options];
                        newOptions[idx] = e.target.value;
                        setCurrentQuestion({ ...currentQuestion, options: newOptions });
                      }}
                      className="option-input"
                    />
                    <label className="correct-label">
                      <input
                        type="radio"
                        name="correctAnswer"
                        checked={currentQuestion.correctAnswer === idx}
                        onChange={() => setCurrentQuestion({ ...currentQuestion, correctAnswer: idx })}
                      />
                      სწორია
                    </label>
                  </div>
                ))}
              </div>
            ) : (
              <textarea
                placeholder="ნიმუშის პასუხი (არასავალდებულო - რეფერენსისთვის)"
                value={currentQuestion.sampleAnswer}
                onChange={(e) => setCurrentQuestion({ ...currentQuestion, sampleAnswer: e.target.value })}
                className="quiz-textarea"
                rows="2"
              />
            )}

            <button onClick={addQuestion} className="add-question-button">
              კითხვის კვიზზე დამატება
            </button>
          </div>

          {newQuiz.questions.length > 0 && (
            <div className="creator-section">
              <h2>კითხვები კვიზში ({newQuiz.questions.length})</h2>
              <div className="questions-list">
                {newQuiz.questions.map((q, idx) => (
                  <div key={idx} className="question-preview">
                    <div className="question-preview-header">
                      <span className="question-number">Q{idx + 1}</span>
                      <span className="question-type-badge">{q.type}</span>
                      <button onClick={() => removeQuestion(idx)} className="remove-button">×</button>
                    </div>
                    <p className="question-text">{q.question}</p>
                    {q.type === 'multiple-choice' && (
                      <ul className="options-preview">
                        {q.options.map((opt, i) => (
                          opt && <li key={i} className={i === q.correctAnswer ? 'correct-option' : ''}>{opt}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
              <button onClick={saveQuiz} className="save-quiz-button">
                კვიზის შენახვა
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="quizzes-list">
          <h2>თქვენი კვიზები ({quizzes.length})</h2>
          {quizzes.length === 0 ? (
            <div className="empty-state">
              <p>ჯერ არც ერთი კვიზი არ არის. შექმენით თქვენი პირველი კვიზი!</p>
            </div>
          ) : (
            <div className="quiz-grid">
              {quizzes.map((quiz) => (
                <div key={quiz.id} className="quiz-item">
                  <h3>{quiz.title}</h3>
                  <p>{quiz.description}</p>
                  <div className="quiz-item-meta">
                    <span>{quiz.questions.length} კითხვა</span>
                    <button onClick={() => deleteQuiz(quiz.id)} className="delete-button">
                      წაშლა
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default TeacherDashboard;
