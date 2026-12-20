import type { FieldValues } from 'react-hook-form';
import { wait } from '@/mocks/wait.ts';
import { toLowerCase } from '@/utils/toLowerCase.ts';
import { SETUP_FIELDS } from '../fields.ts';
import { PROVIDER_IDS, type Provider } from '../ids.ts';
import { type SetupValues, setupSchema } from '../validation.ts';
import { TAKEN_PORTAL_ADDRESSES } from './checkPortalAddress.ts';
import responses from './responses.json';

export const DELAY_MS = 800;

// Where the application was started: the public site, or a lawyer's portal finishing payment setup (#27).
// The values are the backend's.
export const ORIGINS = {
  landing: 'landing',
  portal: 'subdomain',
} as const;

export type Origin = (typeof ORIGINS)[keyof typeof ORIGINS];

// The providers that send every answer; the others send only the portal address.
export type PaymentProvider = Exclude<Provider, typeof PROVIDER_IDS.later>;

// The answers under the backend's names: the portal address goes as subdomain.
export type ApplicationAnswers = Omit<
  SetupValues,
  typeof SETUP_FIELDS.portalAddress
> & { subdomain: string };

export type ApplicationRequest =
  | { answers: ApplicationAnswers; origin: Origin; provider: PaymentProvider }
  | { origin: Origin; provider: typeof PROVIDER_IDS.later; subdomain: string };

export type ApplicationResponse = { body: string; status: number };

// What a path sends: every answer for a payment provider, otherwise only the portal address, named
// subdomain as the backend expects. The answers go through the schema, so they're typed and sent the way
// they were checked (trimmed); every screen passed before sending, so parse() does not throw.
export const buildApplicationRequest = (
  provider: Provider,
  values: FieldValues,
): ApplicationRequest =>
  isPaymentProvider(provider)
    ? {
        answers: toApplicationAnswers(values),
        origin: ORIGINS.landing,
        provider,
      }
    : {
        origin: ORIGINS.landing,
        provider,
        subdomain: String(values[SETUP_FIELDS.portalAddress]).trim(),
      };

const isPaymentProvider = (provider: Provider): provider is PaymentProvider =>
  provider !== PROVIDER_IDS.later;

// A stand-in for the backend until it's connected (#43, #143). These can be tried by hand: the portal
// address late, or any TAKEN_PORTAL_ADDRESSES name, comes back taken; the portal address fail and an
// About you email of error@example.com return the server error.
export const submitApplication = async (
  request: ApplicationRequest,
): Promise<ApplicationResponse> => {
  await wait(DELAY_MS);

  const subdomain =
    request.provider === PROVIDER_IDS.later
      ? request.subdomain
      : request.answers.subdomain;

  if (subdomain === 'late' || TAKEN_PORTAL_ADDRESSES.has(subdomain)) {
    return responses.applicationPortalAddressTaken;
  }

  return subdomain === 'fail' ||
    (request.provider !== PROVIDER_IDS.later &&
      toLowerCase(request.answers.email) === 'error@example.com')
    ? responses.serverError
    : responses.success;
};

const toApplicationAnswers = (values: FieldValues): ApplicationAnswers => {
  const { portalAddress, ...answers } = setupSchema.parse(values);

  return { ...answers, subdomain: portalAddress };
};
