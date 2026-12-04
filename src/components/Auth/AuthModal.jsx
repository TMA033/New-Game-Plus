import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/AuthContext';
import { RegisterForm } from './RegisterForm';
import { LoginForm } from './LoginForm';
import './AuthModal.css';

export function AuthModal({ onClose }) {
  const [activeTab, setActiveTab] = useState('login');
  const navigate = useNavigate();
  const { redirectAfterAuth } = useAuth();


  // Prevents user from scrolling while auth modal is up
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  // closes modal if clicked outside of
  function handleOverlayClick(e) {
    if (e.target === e.currentTarget) {
      onClose();
    }
  }

  function handleAuthSuccess() {
    onClose();

    if(redirectAfterAuth) {
      navigate(redirectAfterAuth, {replace: true});
    }
  }

  return (
    <div className="auth-modal-overlay" onClick={handleOverlayClick}>
      <div className="auth-modal">

        <button
          type="button"
          className="auth-modal-close"
          onClick={onClose}
          aria-label="Close authentication modal"
        >
          &times;
        </button>

        <h2 className="auth-modal-title">
          Welcome to Game Tracker
        </h2>

        <div className="auth-modal-tabs">
          <button
            type="button"
            className={`auth-tab ${activeTab === 'login' ? 'active' : ''}`}
            onClick={() => setActiveTab('login')}
          >
            Login
          </button>

          <button
            type="button"
            className={`auth-tab ${activeTab === 'register' ? 'active' : ''}`}
            onClick={() => setActiveTab('register')}
          >
            Sign Up
          </button>
        </div>

        {activeTab === 'login' ? (
          <LoginForm onSuccess={handleAuthSuccess} />
        ) : (
          <RegisterForm onSuccess={handleAuthSuccess} />
        )}

      </div>
    </div>
  );
}