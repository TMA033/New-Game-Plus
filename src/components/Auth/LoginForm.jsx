import { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../../hooks/AuthContext';
import "./AuthForm.css";

export function LoginForm({ onSuccess }) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const { setUser } = useAuth();

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMessage('');

    const loginData = {
      identifier: identifier,
      password: password
    }

    try {
      setIsLoading(true);
      const response = await axios.post(`${import.meta.env.VITE_API_URL}/api/auth/login`, loginData, {withCredentials: true});
      setUser(response.data.user);
      onSuccess();
    } catch (error) {
      setErrorMessage(error.response?.data?.message || 'Something went wrong. Try again later');
    } finally {
      setIsLoading(false);
    }

  }

  return (
    <div>
      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="auth-form-group">
          <label htmlFor="identifier">Username or Email</label>
          <input type="text" id="identifier" name="identifier" value={identifier} onChange={(e) => setIdentifier(e.target.value)}/>
        </div>

        <div className="auth-form-group">
          <label htmlFor="password">Password</label>
          <input type="password" id="password" name="password" value={password} onChange={(e) => setPassword(e.target.value)}/>
        </div>

        {errorMessage && <p className='error-message'>&#10071; {errorMessage}</p>}

        <button className="auth-submit-btn" type="submit" disabled={isLoading}>
          {isLoading ? 'Logging in...' : 'Login'}
        </button>
      </form>
    </div>
  )
}