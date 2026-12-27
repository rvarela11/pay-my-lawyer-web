import { wait } from '@/mocks/wait.ts';
import responses from './responses.json';
import type { ResetPasswordValues } from './validation.ts';

type ResetPasswordRequest = ResetPasswordValues & {
  token: string;
};

export type ResetPasswordResponse = {
  body: string;
  status: number;
};

export const DELAY_MS = 800;

// The link's token picks the sample answer: "expired", "error", or anything else to succeed.
export const submitResetPassword = async ({
  token,
}: ResetPasswordRequest): Promise<ResetPasswordResponse> => {
  await wait(DELAY_MS);

  if (token === 'expired') {
    return responses.invalidLink;
  }

  return token === 'error' ? responses.serverError : responses.success;
};
