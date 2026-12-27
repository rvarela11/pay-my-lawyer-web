import { wait } from '@/mocks/wait.ts';
import { toLowerCase } from '@/utils/toLowerCase.ts';
import responses from './responses.json';
import type { ForgotPasswordValues } from './validation.ts';

export type ForgotPasswordResponse = {
  body: string;
  status: number;
};

export const DELAY_MS = 800;

// The answer is the same whether or not the email has an account.
export const submitForgotPassword = async (
  values: ForgotPasswordValues,
): Promise<ForgotPasswordResponse> => {
  await wait(DELAY_MS);

  return toLowerCase(values.email) === 'error@example.com'
    ? responses.serverError
    : responses.success;
};
