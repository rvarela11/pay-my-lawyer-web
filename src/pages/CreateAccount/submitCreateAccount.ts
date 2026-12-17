import { wait } from '@/mocks/wait.ts';
import { toLowerCase } from '@/utils/toLowerCase.ts';
import responses from './responses.json';
import type { CreateAccountValues } from './validation.ts';

export type CreateAccountResponse = {
  body: string;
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
      return responses.success;
  }
};
