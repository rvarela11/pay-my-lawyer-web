import { useOutletContext } from 'react-router';

// What the wizard layout shares with its screens through <Outlet context>.
// isSubmitting: the application is on its way, or the portal address is being checked, so Review's Edit links
// are closed.
// submitError: why the last send or check failed, shown on the screen it happened on.
export type SetupContext = {
  isSubmitting: boolean;
  submitError: string | null;
};

export const useSetupContext = () => useOutletContext<SetupContext>();
