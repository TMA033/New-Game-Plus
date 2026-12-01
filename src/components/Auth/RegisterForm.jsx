import { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../../hooks/AuthContext';
import "./AuthForm.css";

export function RegisterForm({ onSuccess }) {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { setUser } = useAuth();


  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMessage('');

    const userDetails = {
      username: username,
      email: email,
      password: password
    }

    try {
      setIsLoading(true);
      const response = await axios.post(`${import.meta.env.VITE_API_URL}/api/auth/register`, userDetails, {withCredentials: true});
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
          <label htmlFor="username">Username</label>
          <input type="text" id="username" name="username" value={username} onChange={(e) => setUsername(e.target.value)}/>
        </div>

        <div className="auth-form-group">
          <label htmlFor="email">Email</label>
          <input type="email" id="email" name="email" value={email} onChange={(e) => setEmail(e.target.value)}/>
        </div>

        <div className="auth-form-group">
          <label htmlFor="password">Password</label>
          <input type="password" id="password" name="password" value={password} onChange={(e) => setPassword(e.target.value)}/>
        </div>


        {errorMessage && <p className='error-message'>&#10071; {errorMessage}</p>}


        <button className="auth-submit-btn" type="submit" disabled={isLoading} >
          {isLoading ? 'Registering...' : 'Register'}
        </button>

      </form>
    </div>
  );
}