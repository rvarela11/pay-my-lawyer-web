import { useState } from 'react';
import { Navigate, Outlet } from 'react-router';
import { PATHS } from '@/routes/paths.ts';
import { isSignedIn } from '@/session/session.ts';

export const RequireSession = () => {
  // Checked once, on the way in. If the session expires later, leaving would erase unsent answers.
  const [isAllowed] = useState(isSignedIn);

  return isAllowed ? <Outlet /> : <Navigate replace to={PATHS.signIn} />;
};
