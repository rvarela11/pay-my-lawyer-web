import { useState } from 'react';
import { Navigate, Outlet } from 'react-router';
import { PATHS } from '@/routes/paths.ts';
import { getSession } from '@/session/session.ts';

export const SetupGuard = () => {
  // Read once, on the way in. If the session expires later, leaving would erase unsent answers.
  const [session] = useState(getSession);

  if (!session) {
    return <Navigate replace to={PATHS.signIn} />;
  }

  return session.subdomain ? (
    <Navigate replace to={PATHS.portal} />
  ) : (
    <Outlet />
  );
};
