import { PATHS } from '@/routes/paths.ts';
import {
  ABOUT_FIELDS,
  BUSINESS_FIELDS,
  FIELDS,
  OWNERS_FIELDS,
  PORTAL_ADDRESS_FIELDS,
} from './fields.ts';
import {
  PROVIDER_IDS,
  type Provider,
  SCREEN_IDS,
  type ScreenId,
} from './ids.ts';

type Screen = {
  // The names Next checks, in the form the screen belongs to.
  fields: readonly string[];
  // Whether the screen has a Back button. It's hidden after submitting, since Back would lead into the
  // locked answers (Portal's previous screen is Review).
  hasBack: boolean;
  // Whether the screen closes once the application is sent: its answers went with it, so opening it
  // redirects to the furthest screen.
  lockedAfterSubmit: boolean;
  // The main button's label; null means the screen has no main button (Portal ends the wizard).
  // NEXT_LABEL_OVERRIDES replaces it on one provider's path, and Back to review replaces it at runtime once
  // Review has been reached.
  nextLabel: string | null;
  path: string;
  title: string;
};

export type Stage = { label: string; screens: readonly ScreenId[] };

// A screen's main button label on one provider's path, where it differs from SCREENS.
const NEXT_LABEL_OVERRIDES: Partial<
  Record<Provider, Partial<Record<ScreenId, string>>>
> = {
  [PROVIDER_IDS.later]: { [SCREEN_IDS.portalAddress]: 'Create portal' },
};

// Every screen, by id. Order and grouping come from STAGES, never from numbers.
export const SCREENS: Record<ScreenId, Screen> = {
  [SCREEN_IDS.about]: {
    fields: ABOUT_FIELDS,
    hasBack: true,
    lockedAfterSubmit: true,
    nextLabel: 'Next',
    path: PATHS.setupAbout,
    title: 'About you',
  },
  [SCREEN_IDS.business]: {
    fields: BUSINESS_FIELDS,
    hasBack: true,
    lockedAfterSubmit: true,
    nextLabel: 'Next',
    path: PATHS.setupBusiness,
    title: 'Business details',
  },
  [SCREEN_IDS.owners]: {
    fields: OWNERS_FIELDS,
    hasBack: true,
    lockedAfterSubmit: true,
    nextLabel: 'Next',
    path: PATHS.setupOwners,
    title: 'Beneficial owners',
  },
  [SCREEN_IDS.portal]: {
    fields: [],
    hasBack: true,
    lockedAfterSubmit: false,
    nextLabel: null,
    path: PATHS.setupPortal,
    title: 'Portal',
  },
  [SCREEN_IDS.portalAddress]: {
    fields: PORTAL_ADDRESS_FIELDS,
    hasBack: true,
    lockedAfterSubmit: true,
    nextLabel: 'Next',
    path: PATHS.setupPortalAddress,
    title: 'Choose your portal address',
  },
  [SCREEN_IDS.provider]: {
    fields: [FIELDS.provider],
    hasBack: false,
    lockedAfterSubmit: true,
    nextLabel: 'Next',
    path: PATHS.setupProvider,
    title: 'How would you like to get paid?',
  },
  [SCREEN_IDS.review]: {
    fields: [],
    hasBack: true,
    lockedAfterSubmit: true,
    nextLabel: 'Submit application',
    path: PATHS.setupReview,
    title: 'Review & submit',
  },
};

// The stages each path shows in the step indicator. A path with no stages shows no indicator.
export const STAGES: Record<Provider, readonly Stage[]> = {
  [PROVIDER_IDS.later]: [],
  [PROVIDER_IDS.usio]: [
    { label: 'Portal address', screens: [SCREEN_IDS.portalAddress] },
    {
      label: 'Business details',
      screens: [SCREEN_IDS.business, SCREEN_IDS.about],
    },
    { label: 'Beneficial owners', screens: [SCREEN_IDS.owners] },
    { label: 'Review & submit', screens: [SCREEN_IDS.review] },
    { label: 'Portal', screens: [SCREEN_IDS.portal] },
  ],
};

// The screen whose Next sends the application, on each provider's path.
export const SUBMIT_SCREENS = {
  [PROVIDER_IDS.later]: SCREEN_IDS.portalAddress,
  [PROVIDER_IDS.usio]: SCREEN_IDS.review,
} as const satisfies Record<Provider, ScreenId>;

// The main button's label: the provider's override, otherwise the screen's own.
export const getNextLabel = (
  screen: ScreenId,
  provider: Provider | null,
): string | null =>
  (provider && NEXT_LABEL_OVERRIDES[provider]?.[screen]) ??
  SCREENS[screen].nextLabel;

export const getScreenByPath = (pathname: string): ScreenId | null => {
  const match = Object.entries(SCREENS).find(
    ([, { path }]) => pathname === path || pathname === `${path}/`,
  );

  return match ? (match[0] as ScreenId) : null;
};

// The screens after the provider choice, in order.
export const getScreenOrder = (provider: Provider): ScreenId[] =>
  provider === PROVIDER_IDS.later
    ? [SCREEN_IDS.portalAddress, SCREEN_IDS.portal]
    : STAGES[provider].flatMap((stage) => stage.screens);

export const getStagePosition = (
  provider: Provider | null,
  screen: ScreenId,
): { label: string; number: number; total: number } | null => {
  if (!provider) {
    return null;
  }

  const stages = STAGES[provider];
  const index = stages.findIndex((stage) => stage.screens.includes(screen));

  return index === -1
    ? null
    : { label: stages[index].label, number: index + 1, total: stages.length };
};

export const isProvider = (value: unknown): value is Provider =>
  (Object.values(PROVIDER_IDS) as unknown[]).includes(value);

export const isScreenId = (value: unknown): value is ScreenId =>
  (Object.values(SCREEN_IDS) as unknown[]).includes(value);
