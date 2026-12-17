import { wait } from '@/mocks/wait.ts';
import responses from './responses.json';

export type SubdomainCheckResponse = {
  // The answer, or the error's text when the check fails.
  body: { available: boolean; reason: string | null } | string;
  status: number;
};

export const CHECK_DELAY_MS = 800;

// Why a subdomain can't be used.
export const SUBDOMAIN_REASONS = {
  reserved: 'reserved',
  taken: 'taken',
} as const;

// A stand-in for the backend's check until it exists (#142). These names return each answer, so they
// can be tried by hand; any other name is available.
export const checkSubdomain = async (
  subdomain: string,
): Promise<SubdomainCheckResponse> => {
  await wait(CHECK_DELAY_MS);

  switch (subdomain) {
    case 'admin':
    case 'pay':
    case 'www':
      return responses.subdomainReserved;
    case 'error':
      return responses.serverError;
    case 'taken':
      return responses.subdomainTaken;
    default:
      return responses.subdomainAvailable;
  }
};
