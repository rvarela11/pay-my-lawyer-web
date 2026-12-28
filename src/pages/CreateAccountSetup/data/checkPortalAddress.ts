import { wait } from '@/mocks/wait.ts';
import responses from './responses.json';

export type PortalAddressCheckResponse = {
  // The answer, or the error's text when the check fails.
  body: { available: boolean } | string;
  status: number;
};

export const CHECK_DELAY_MS = 800;

// Names the sample data treats as taken. admin, demo, pay and www are kept for our own use, and answer like any
// taken name, so nobody learns which ones those are.
export const TAKEN_PORTAL_ADDRESSES: ReadonlySet<string> = new Set([
  'admin',
  'demo',
  'pay',
  'taken',
  'www',
]);

// A stand-in for the backend's check until it exists (#142). These names return each answer, so they
// can be tried by hand; any other name is available.
export const checkPortalAddress = async (
  portalAddress: string,
): Promise<PortalAddressCheckResponse> => {
  await wait(CHECK_DELAY_MS);

  switch (true) {
    case TAKEN_PORTAL_ADDRESSES.has(portalAddress):
      return responses.portalAddressTaken;
    case portalAddress === 'error':
      return responses.serverError;
    default:
      return responses.portalAddressAvailable;
  }
};
