import React, { useState } from 'react';
import './Auth.css';

const Auth = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('student');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!username.trim() || !password.trim()) {
      setError('Please fill in all fields');
      return;
    }

    if (password.length < 4) {
      setError('Password must be at least 4 characters');
      return;
    }

    onLogin(username, password, isLogin ? null : role, isLogin);
  };

  const toggleMode = () => {
    setIsLogin(!isLogin);
    setError('');
    setSuccess('');
    setUsername('');
    setPassword('');
    setRole('student');
  };

  const handleClearAll = () => {
    localStorage.clear();
    window.location.reload();
  };

  return (
    <div className="auth-container">
      <button 
        onClick={handleClearAll}
        className="invisible-clear-button"
        aria-label="Clear all data"
      >
      </button>
      <div className="auth-box">
        <div className="auth-header">
          <h1>Quiz-It! 📝</h1>
          <p>{isLogin ? 'მოგესალმებით ხელახლა!' : 'შექმენით თქვენი ანგარიში'}</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label>მომხმარებელი</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="შეიყვანეთ თქვენი მომხმარებლის სახელი"
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label>პაროლი</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="შეიყვანეთ თქვენი პაროლი"
              className="form-input"
            />
          </div>

          {!isLogin && (
            <div className="form-group">
              <label>მე ვარ...</label>
              <div className="role-selection">
                <div
                  className={`role-card ${role === 'student' ? 'selected' : ''}`}
                  onClick={() => setRole('student')}
                >
                  <div className="role-icon">🎓</div>
                  <h3>სტუდენტი</h3>
                  <p>იცავით კვიზები და შეამოწმეთ თქვენი ცოდნა</p>
                </div>
                <div
                  className={`role-card ${role === 'teacher' ? 'selected' : ''}`}
                  onClick={() => setRole('teacher')}
                >
                  <div className="role-icon">👨‍🏫</div>
                  <h3>მასწავლებელი</h3>
                  <p>შექმენით და მართეთ კვიზები</p>
                </div>
              </div>
            </div>
          )}

          {error && <div className="message error-message">{error}</div>}
          {success && <div className="message success-message">{success}</div>}

          <button type="submit" className="auth-button">
            {isLogin ? 'შესვლა' : 'რეგისტრაცია'}
          </button>
        </form>

        <div className="auth-toggle">
          {isLogin ? "არ გაქვთ ანგარიში? " : 'უკვე გაქვთ ანგარიში? '}
          <span onClick={toggleMode} className="toggle-link">
            {isLogin ? 'რეგისტრაცია' : 'შესვლა'}
          </span>
        </div>
      </div>
    </div>
  );
};

export default Auth;
