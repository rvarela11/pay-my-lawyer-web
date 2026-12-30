import { useSyncExternalStore } from 'react';
import { useNavigate } from 'react-router';
import { PATHS } from '@/routes/paths.ts';
import { endSession } from './endSession.ts';
import { hasPortal, isSignedIn, subscribeToSession } from './session.ts';

export const useSession = () => {
  const navigate = useNavigate();

  const signOut = async () => {
    // Leave first, so a page that needs a session is gone before the session is.
    await navigate(PATHS.signIn);
    endSession();
    // The Sign out button is gone now, which would drop focus to <body> (WCAG 2.4.3).
    document.getElementById('main')?.focus();
  };

  return {
    hasPortal: useSyncExternalStore(subscribeToSession, hasPortal),
    isSignedIn: useSyncExternalStore(subscribeToSession, isSignedIn),
    signOut,
  };
};
