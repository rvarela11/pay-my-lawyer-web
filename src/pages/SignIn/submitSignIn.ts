import { ApiError } from '@/api/ApiError.ts';
import { callApi } from '@/api/callApi.ts';
import { createSampleSession } from '@/mocks/createSampleSession.ts';
import { wait } from '@/mocks/wait.ts';
import { type Session, sessionSchema } from '@/session/session.ts';
import { toLowerCase } from '@/utils/toLowerCase.ts';
import type { SignInValues } from './validation.ts';

export const DELAY_MS = 800;

const getSampleSession = (email: string) => {
  switch (toLowerCase(email)) {
    case 'demo@example.com':
      return createSampleSession('demo');
    case 'wrong@example.com':
      throw new ApiError('Sample wrong password', { status: 401 });
    case 'error@example.com':
      throw new ApiError('Sample server error', { status: 500 });
    default:
      return createSampleSession();
  }
};

export const submitSignIn = async (values: SignInValues): Promise<Session> => {
  if (!import.meta.env.VITE_API_URL) {
    await wait(DELAY_MS);

    return getSampleSession(values.email);
  }

  return callApi({
    body: values,
    path: '/api/auth/sign-in',
    schema: sessionSchema,
  });
};
