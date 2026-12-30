import { z } from 'zod';
import { apiClient } from '@/api/apiClient.ts';
import { clearSession, isSignedIn } from './session.ts';

// The API answers with an empty body.
const signOutSchema = z.literal('');

const requestSignOut = async () => {
  try {
    await apiClient.post({
      path: '/api/auth/sign-out',
      schema: signOutSchema,
      withToken: true,
    });
  } catch {
    // The person is already signed out here, and the sign-in expires by itself.
  }
};

// Signs the person out here and in their firm's portal.
export const endSession = () => {
  if (import.meta.env.VITE_API_URL && isSignedIn()) {
    // Not awaited, so a slow API doesn't hold up signing out. It reads the token before the next line clears it.
    void requestSignOut();
  }

  clearSession();
};
