import { useOutletContext } from 'react-router';

// What the wizard layout shares with its screens through <Outlet context>.
// isSubmitting: the application or Create portal is on its way, or the subdomain is being checked, so Review's Edit links are
// closed.
// submitError: why the last submit, Create portal or check failed, shown on Review or Subdomain.
export type SetupContext = {
  isSubmitting: boolean;
  submitError: string | null;
};

export const useSetupContext = () => useOutletContext<SetupContext>();
