import { wait } from '@/mocks/wait.ts';
import { toLowerCase } from '@/utils/toLowerCase.ts';
import { PROVIDER_IDS, type Provider } from '../ids.ts';
import type { SetupValues } from '../validation.ts';
import responses from './responses.json';

// Where the application was started: the public site, or a lawyer's portal finishing payment setup (#27).
export const ORIGINS = {
  landing: 'landing',
  subdomain: 'subdomain',
} as const;

export type Origin = (typeof ORIGINS)[keyof typeof ORIGINS];

// The providers an application is sent to; "Set up payments later" never reaches Review.
export type PaymentProvider = Exclude<Provider, typeof PROVIDER_IDS.later>;

export type ApplicationRequest = {
  answers: SetupValues;
  origin: Origin;
  provider: PaymentProvider;
};

export type ApplicationResponse = { body: string; status: number };

export const DELAY_MS = 800;

export const isPaymentProvider = (
  provider: Provider | null,
): provider is PaymentProvider =>
  provider !== null && provider !== PROVIDER_IDS.later;

// A stand-in for the backend until it's connected (#43). An About you email of error@example.com
// returns the server error, so the failure can be tried by hand.
export const submitApplication = async (
  request: ApplicationRequest,
): Promise<ApplicationResponse> => {
  await wait(DELAY_MS);

  return toLowerCase(request.answers.email) === 'error@example.com'
    ? responses.serverError
    : responses.success;
};
