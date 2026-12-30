import { useEffect } from 'react';
import { Navigate } from 'react-router';
import { PATHS } from '@/routes/paths.ts';
import { endSession } from '@/session/endSession.ts';

// The portal opens this after Logout, so people end up signed out of both.
export const SignOut = () => {
  useEffect(() => {
    endSession();
  }, []);

  return <Navigate replace to={PATHS.signIn} />;
};
