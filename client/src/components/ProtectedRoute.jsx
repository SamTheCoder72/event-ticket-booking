import { useEffect } from 'react';
import { getStoredToken } from '../services/api';

export default function ProtectedRoute({ children, onRedirectToLogin }) {
  const token = getStoredToken();
  const hasToken = Boolean(token && token.trim());

  useEffect(() => {
    if (!hasToken) {
      onRedirectToLogin('Please sign in to continue');
    }
  }, [hasToken, onRedirectToLogin]);

  if (!hasToken) {
    return null;
  }

  return children;
}
