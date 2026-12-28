import { wait } from '@/mocks/wait.ts';
import { toLowerCase } from '@/utils/toLowerCase.ts';
import responses from './responses.json';
import type { SignInValues } from './validation.ts';

export const DELAY_MS = 800;

const getSampleResponse = (email: string) => {
  switch (toLowerCase(email)) {
    case 'wrong@example.com':
      return responses.wrong;
    case 'error@example.com':
      return responses.serverError;
    default:
      return responses.success;
  }
};

export const submitSignIn = async (
  values: SignInValues,
): Promise<{ status: number }> => {
  const apiUrl = import.meta.env.VITE_API_URL;

  if (!apiUrl) {
    await wait(DELAY_MS);

    return getSampleResponse(values.email);
  }

  return fetch(`${apiUrl}/api/auth/sign-in`, {
    body: JSON.stringify(values),
    headers: { 'Content-Type': 'application/json' },
    method: 'POST',
  });
};
