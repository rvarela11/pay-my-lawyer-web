import type { Session } from '@/session/session.ts';

const FIVE_HOURS_MS = 5 * 60 * 60 * 1000;

// What the API returns after signing in, for when there is no API.
export const createSampleSession = (
  subdomain: string | null = null,
): Session => ({
  expiresAt: new Date(Date.now() + FIVE_HOURS_MS).toISOString(),
  subdomain,
  token: 'sample-token',
});
