import { wait } from '@/mocks/wait.ts';
import responses from './responses.json';

export type SubdomainCheckResponse = {
  // The answer, or the error's text when the check fails.
  body: { available: boolean } | string;
  status: number;
};

export const CHECK_DELAY_MS = 800;

// A stand-in for the backend's check until it exists (#142). These names return each answer, so they
// can be tried by hand; any other name is available. admin, pay and www are kept for our own use, and
// answer like any taken name, so nobody learns which ones those are.
export const checkSubdomain = async (
  subdomain: string,
): Promise<SubdomainCheckResponse> => {
  await wait(CHECK_DELAY_MS);

  switch (subdomain) {
    case 'admin':
    case 'pay':
    case 'taken':
    case 'www':
      return responses.subdomainTaken;
    case 'error':
      return responses.serverError;
    default:
      return responses.subdomainAvailable;
  }
};
