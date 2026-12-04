import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/AuthContext';
import { useEffect, useRef } from 'react';


export function ProtectedRoute({children}) {
  const {user, isAuthLoading, openAuthModal} = useAuth();
  const location = useLocation();

  const wasAuthenticated = useRef(false);


  useEffect(() => {
    if (isAuthLoading) return;

    if (user) {
      wasAuthenticated.current = true;
    } else if (!wasAuthenticated.current) {
      openAuthModal(location.pathname);
    }
  }, [user, isAuthLoading, openAuthModal]);



  if (isAuthLoading) {
    return null;
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  return children;
}