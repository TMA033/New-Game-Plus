import { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  useEffect(() => {
    async function checkAuth() {
      try {
        const response = await axios.get(
          `${import.meta.env.VITE_API_URL}/api/auth/me`,
          { withCredentials: true }
        );

        setUser(response.data.user);
      } catch (error) {
        setUser(null);

        if (error.response?.status !== 401) {
          console.error(error.message);
        }
      } finally {
        setIsAuthLoading(false);
      }
    }

    checkAuth();
  }, []);


  
  async function logout() {
    try {
      await axios.post(
        `${import.meta.env.VITE_API_URL}/api/auth/logout`,
        {},
        { withCredentials: true }
      );

      setUser(null);
    } catch (error) {
      console.error(error.response?.data?.message || error.message);
    }
  }

  return (
    <AuthContext.Provider value={{ user, setUser, isAuthLoading, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}