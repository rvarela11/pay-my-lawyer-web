import { useEffect } from 'react';
import { Navigate } from 'react-router';
import { PATHS } from '@/routes/paths.ts';
import { clearSession } from '@/session/session.ts';

// The portal opens this after Logout, so people end up signed out of both.
export const SignOut = () => {
  useEffect(() => {
    clearSession();
  }, []);

  return <Navigate replace to={PATHS.signIn} />;
};
