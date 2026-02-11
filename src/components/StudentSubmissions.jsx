import React, { useState, useEffect } from 'react';
import './StudentSubmissions.css';

const StudentSubmissions = ({ onBack }) => {
  const [submissions, setSubmissions] = useState([]);
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [openEndedGrades, setOpenEndedGrades] = useState({});
  const [comments, setComments] = useState({});

  useEffect(() => {
    loadSubmissions();
  }, []);

  const loadSubmissions = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/submissions');
      if (response.ok) {
        const data = await response.json();
        setSubmissions(data);
      }
    } catch (error) {
      console.error('Error loading submissions:', error);
    }
  };

  const handleGradeOpenEnded = (submissionId, questionId, isCorrect) => {
    const key = `${submissionId}_${questionId}`;
    setOpenEndedGrades({
      ...openEndedGrades,
      [key]: isCorrect
    });
  };

  const handleCommentChange = (submissionId, questionId, comment) => {
    const key = `${submissionId}_${questionId}`;
    setComments({
      ...comments,
      [key]: comment
    });
  };

  const saveGrades = async () => {
    if (!selectedSubmission) return;

    // Update grading for open-ended questions
    const gradedAnswers = selectedSubmission.answers.map(answer => {
      if (answer.questionType === 'open-ended') {
        const key = `${selectedSubmission.id}_${answer.questionId}`;
        const commentKey = `${selectedSubmission.id}_${answer.questionId}`;
        return {
          ...answer,
          teacherGrade: openEndedGrades[key],
          teacherComment: comments[commentKey] || answer.teacherComment || '',
          gradedBy: 'teacher'
        };
      }
      return answer;
    });

    // Calculate new score including graded open-ended questions
    let newScore = 0;
    gradedAnswers.forEach(answer => {
      if (answer.questionType === 'multiple-choice') {
        if (answer.userAnswer === answer.correctAnswer) {
          newScore++;
        }
      } else if (answer.questionType === 'open-ended') {
        // Only count if teacher has explicitly graded it as correct
        if (answer.teacherGrade === true) {
          newScore++;
        }
      }
    });

    try {
      const response = await fetch(`http://localhost:5000/api/submissions/${selectedSubmission.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          answers: gradedAnswers,
          score: newScore,
          graded: true
        }),
      });

      if (response.ok) {
        alert('Grades and comments saved successfully!');
        
        // Reload submissions
        const submissionsResponse = await fetch('http://localhost:5000/api/submissions');
        if (submissionsResponse.ok) {
          const data = await submissionsResponse.json();
          setSubmissions(data);
        }
        
        setSelectedSubmission(null);
        setOpenEndedGrades({});
        setComments({});
      } else {
        alert('Error saving grades');
      }
    } catch (error) {
      console.error('Error saving grades:', error);
      alert('Error saving grades');
    }
  };

  if (selectedSubmission) {
    return (
      <div className="submissions-container">
        <div className="submissions-header">
          <h2>გადაცემის გადახედვა</h2>
          <button onClick={() => setSelectedSubmission(null)} className="back-btn">
            ← გადაცემებზე დაბრუნება
          </button>
        </div>

        <div className="submission-info">
          <h3>{selectedSubmission.quizTitle}</h3>
          <p><strong>სტუდენტი:</strong> {selectedSubmission.studentUsername}</p>
          <p><strong>გადაცემულია:</strong> {new Date(selectedSubmission.submittedAt).toLocaleString()}</p>
          <p><strong>სტატუსი:</strong> {selectedSubmission.graded ? 'შეფასებულია ✓' : 'გადახედვის მოლოდინში'}</p>
        </div>

        <div className="answers-review-section">
          <h3>პასუხების გადახედვა</h3>
          {selectedSubmission.answers.map((answer, index) => (
            <div key={index} className="answer-review-card">
              <div className="answer-review-header">
                <span className="question-num">კითხვა {index + 1}</span>
                <span className={`type-badge ${answer.questionType}`}>
                  {answer.questionType === 'multiple-choice' ? 'ამოცანა არჩევანით' : 'ღია ტიპის'}
                </span>
              </div>

              <p className="question-text">{answer.question}</p>

              {answer.questionType === 'multiple-choice' ? (
                <div className="mc-review">
                  <div className="answer-row">
                    <span className="label">სტუდენტის პასუხი:</span>
                    <span className={answer.userAnswer === answer.correctAnswer ? 'correct-ans' : 'incorrect-ans'}>
                      {answer.options[answer.userAnswer]}
                      {answer.userAnswer === answer.correctAnswer ? ' ✓' : ' ✗'}
                    </span>
                  </div>
                  {answer.userAnswer !== answer.correctAnswer && (
                    <div className="answer-row">
                      <span className="label">სწორი პასუხი:</span>
                      <span className="correct-ans">{answer.options[answer.correctAnswer]}</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="open-review">
                  <div className="student-answer-box">
                    <strong>სტუდენტის პასუხი:</strong>
                    <p>{answer.userAnswer}</p>
                  </div>
                  
                  <div className="grading-section">
                    <strong>შეაფასეთ ეს პასუხი:</strong>
                    <div className="grade-buttons">
                      <button
                        className={`grade-btn correct ${openEndedGrades[`${selectedSubmission.id}_${answer.questionId}`] === true ? 'active' : ''}`}
                        onClick={() => handleGradeOpenEnded(selectedSubmission.id, answer.questionId, true)}
                      >
                        ✓ სწორია
                      </button>
                      <button
                        className={`grade-btn incorrect ${openEndedGrades[`${selectedSubmission.id}_${answer.questionId}`] === false ? 'active' : ''}`}
                        onClick={() => handleGradeOpenEnded(selectedSubmission.id, answer.questionId, false)}
                      >
                        ✗ არასწორია
                      </button>
                    </div>
                    {answer.teacherGrade !== undefined && (
                      <p className="previous-grade">
                        ადრე შეფასებულია: <strong>{answer.teacherGrade ? 'სწორია ✓' : 'არასწორია ✗'}</strong>
                      </p>
                    )}
                    
                    <div className="comment-section">
                      <strong>მასწავლებლის კომენტარი:</strong>
                      <textarea
                        className="teacher-comment-input"
                        placeholder="დატოვეთ კომენტარი სტუდენტისთვის..."
                        value={comments[`${selectedSubmission.id}_${answer.questionId}`] || ''}
                        onChange={(e) => handleCommentChange(selectedSubmission.id, answer.questionId, e.target.value)}
                        rows="3"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        <button onClick={saveGrades} className="save-grades-btn">
          ყველა შეფასების შენახვა
        </button>
      </div>
    );
  }

  return (
    <div className="submissions-container">
      <div className="submissions-header">
        <h2>სტუდენტების გადაცემები</h2>
        <button onClick={onBack} className="back-btn">← დაფაზე დაბრუნება</button>
      </div>

      {submissions.length === 0 ? (
        <div className="empty-submissions">
          <p>ჯერ არც ერთი სტუდენტის გადაცემა არ არის.</p>
        </div>
      ) : (
        <div className="submissions-list">
          {submissions.map((submission) => (
            <div key={submission.id} className="submission-card">
              <div className="submission-card-header">
                <h3>{submission.quizTitle}</h3>
                <span className={`status-badge ${submission.graded ? 'graded' : 'pending'}`}>
                  {submission.graded ? 'შეფასებულია' : 'მოლოდინში'}
                </span>
              </div>
              <div className="submission-details">
                <p><strong>სტუდენტი:</strong> {submission.studentUsername}</p>
                <p><strong>გადაცემულია:</strong> {new Date(submission.submittedAt).toLocaleDateString()}</p>
                <p><strong>ქულა:</strong> {submission.score} / {submission.answers.length}</p>
              </div>
              <button 
                onClick={() => {
                  setSelectedSubmission(submission);
                  // Pre-fill existing grades
                  const grades = {};
                  const existingComments = {};
                  submission.answers.forEach(answer => {
                    if (answer.questionType === 'open-ended' && answer.teacherGrade !== undefined) {
                      grades[`${submission.id}_${answer.questionId}`] = answer.teacherGrade;
                    }
                    if (answer.teacherComment) {
                      existingComments[`${submission.id}_${answer.questionId}`] = answer.teacherComment;
                    }
                  });
                  setOpenEndedGrades(grades);
                  setComments(existingComments);
                }}
                className="review-btn"
              >
                გადახედვა და შეფასება
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default StudentSubmissions;
