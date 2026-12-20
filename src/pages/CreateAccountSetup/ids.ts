// Names other code refers to: HTML element ids, screen ids and payment provider ids.

export const PROVIDER_IDS = {
  later: 'later',
  usio: 'usio',
} as const;

export type Provider = (typeof PROVIDER_IDS)[keyof typeof PROVIDER_IDS];

export const SCREEN_IDS = {
  about: 'about',
  business: 'business',
  owners: 'owners',
  portal: 'portal',
  portalAddress: 'portalAddress',
  provider: 'provider',
  review: 'review',
} as const;

export type ScreenId = (typeof SCREEN_IDS)[keyof typeof SCREEN_IDS];

export const TITLE_ID = 'create-account-setup-title';
