import { Navigate, type RouteObject } from 'react-router';
import { PATHS } from '@/routes/paths.ts';
import { CreateAccountSetup } from './CreateAccountSetup.tsx';
import { BusinessScreen } from './screens/BusinessScreen/BusinessScreen.tsx';
import { PlaceholderScreen } from './screens/PlaceholderScreen/PlaceholderScreen.tsx';
import { PortalAddressScreen } from './screens/PortalAddressScreen/PortalAddressScreen.tsx';
import { ProviderScreen } from './screens/ProviderScreen/ProviderScreen.tsx';
import { ReviewScreen } from './screens/ReviewScreen/ReviewScreen.tsx';
import { SCREENS } from './steps.ts';

const SCREEN_ELEMENTS = {
  business: <BusinessScreen />,
  portalAddress: <PortalAddressScreen />,
  provider: <ProviderScreen />,
  review: <ReviewScreen />,
};

// Screens with the date picker load when first opened, so its code stays out of the bundle
// every page downloads.
const LAZY_SCREENS: Partial<Record<string, RouteObject['lazy']>> = {
  about: async () => ({
    Component: (await import('./screens/AboutScreen/AboutScreen.tsx'))
      .AboutScreen,
  }),
  owners: async () => ({
    Component: (await import('./screens/OwnersScreen/OwnersScreen.tsx'))
      .OwnersScreen,
  }),
};

// /create-account/setup is the entry point callers link to; it opens the provider choice.
export const CREATE_ACCOUNT_SETUP_ROUTE: RouteObject = {
  children: [
    { element: <Navigate replace to={PATHS.setupProvider} />, index: true },
    ...Object.entries(SCREENS).map(([id, { path }]): RouteObject => {
      const lazy = LAZY_SCREENS[id];

      return lazy
        ? { lazy, path }
        : {
            element: SCREEN_ELEMENTS[id as keyof typeof SCREEN_ELEMENTS] ?? (
              <PlaceholderScreen />
            ),
            path,
          };
    }),
  ],
  element: <CreateAccountSetup />,
  path: PATHS.createAccountSetup,
};
