import { Navigate } from 'react-router-dom';
import { useAuth } from '../../hooks/AuthContext';
import { useEffect } from 'react';


export function ProtectedRoute({children}) {
  const {user, isAuthLoading, openAuthModal} = useAuth();

  useEffect(() => {
    if (!isAuthLoading && !user) {
      openAuthModal();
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