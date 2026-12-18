import { wait } from '@/mocks/wait.ts';
import { toLowerCase } from '@/utils/toLowerCase.ts';
import { PROVIDER_IDS, type Provider } from '../ids.ts';
import type { SetupValues } from '../validation.ts';
import { TAKEN_SUBDOMAINS } from './checkSubdomain.ts';
import responses from './responses.json';

// Where the application was started: the public site, or a lawyer's portal finishing payment setup (#27).
export const ORIGINS = {
  landing: 'landing',
  subdomain: 'subdomain',
} as const;

export type Origin = (typeof ORIGINS)[keyof typeof ORIGINS];

// The providers an application is sent to; "Set up payments later" never reaches Review.
export type PaymentProvider = Exclude<Provider, typeof PROVIDER_IDS.later>;

// A payment provider sends every answer from Review. Set up payments later sends only its subdomain, from
// Create portal.
export type ApplicationRequest =
  | { answers: SetupValues; origin: Origin; provider: PaymentProvider }
  | { origin: Origin; provider: typeof PROVIDER_IDS.later; subdomain: string };

export type ApplicationResponse = { body: string; status: number };

export const DELAY_MS = 800;

export const isPaymentProvider = (
  provider: Provider | null,
): provider is PaymentProvider =>
  provider !== null && provider !== PROVIDER_IDS.later;

// A stand-in for the backend until it's connected (#43, #143). These can be tried by hand: the subdomain
// late was taken since it was checked (and Create portal, which isn't checked first, finds every
// TAKEN_SUBDOMAINS name taken), the subdomain fail and an About you email of error@example.com
// return the server error.
export const submitApplication = async (
  request: ApplicationRequest,
): Promise<ApplicationResponse> => {
  await wait(DELAY_MS);

  const subdomain =
    request.provider === PROVIDER_IDS.later
      ? request.subdomain
      : request.answers.subdomain;

  if (subdomain === 'late' || TAKEN_SUBDOMAINS.has(subdomain)) {
    return responses.applicationSubdomainTaken;
  }

  return subdomain === 'fail' ||
    (request.provider !== PROVIDER_IDS.later &&
      toLowerCase(request.answers.email) === 'error@example.com')
    ? responses.serverError
    : responses.success;
};
