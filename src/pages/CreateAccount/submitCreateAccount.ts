import { createSampleSession } from '@/mocks/createSampleSession.ts';
import { wait } from '@/mocks/wait.ts';
import type { Session } from '@/session/session.ts';
import { toLowerCase } from '@/utils/toLowerCase.ts';
import responses from './responses.json';
import type { CreateAccountValues } from './validation.ts';

export type CreateAccountResponse = {
  session?: Session;
  status: number;
};

export const DELAY_MS = 800;

export const submitCreateAccount = async (
  values: CreateAccountValues,
): Promise<CreateAccountResponse> => {
  await wait(DELAY_MS);

  switch (toLowerCase(values.email)) {
    case 'duplicate@example.com':
      return responses.duplicate;
    case 'error@example.com':
      return responses.serverError;
    default:
      return { session: createSampleSession(), status: 200 };
  }
};
