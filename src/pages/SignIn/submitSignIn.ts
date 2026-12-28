import { createSampleSession } from '@/mocks/createSampleSession.ts';
import { wait } from '@/mocks/wait.ts';
import { type Session, sessionSchema } from '@/session/session.ts';
import { toLowerCase } from '@/utils/toLowerCase.ts';
import responses from './responses.json';
import type { SignInValues } from './validation.ts';

type SignInResponse = { session?: Session; status: number };

export const DELAY_MS = 800;

const getSampleResponse = (email: string): SignInResponse => {
  switch (toLowerCase(email)) {
    case 'demo@example.com':
      return { session: createSampleSession('demo'), status: 200 };
    case 'wrong@example.com':
      return responses.wrong;
    case 'error@example.com':
      return responses.serverError;
    default:
      return { session: createSampleSession(), status: 200 };
  }
};

export const submitSignIn = async (
  values: SignInValues,
): Promise<SignInResponse> => {
  const apiUrl = import.meta.env.VITE_API_URL;

  if (!apiUrl) {
    await wait(DELAY_MS);

    return getSampleResponse(values.email);
  }

  const response = await fetch(`${apiUrl}/api/auth/sign-in`, {
    body: JSON.stringify(values),
    headers: { 'Content-Type': 'application/json' },
    method: 'POST',
  });

  return {
    session: response.ok
      ? sessionSchema.parse(await response.json())
      : undefined,
    status: response.status,
  };
};
