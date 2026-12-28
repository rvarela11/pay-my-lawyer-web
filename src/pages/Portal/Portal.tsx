import { Typography } from '@mui/material';
import { useEffect } from 'react';
import { Navigate } from 'react-router';
import { FormPage } from '@/components/FormPage/FormPage.tsx';
import { PATHS } from '@/routes/paths.ts';
import { getSession } from '@/session/session.ts';
import { getPortalUrl } from '@/utils/getPortalUrl.ts';

// Opens the firm's portal, or stands in for it when this version of the site has none.
export const Portal = () => {
  const session = getSession();
  const subdomain = session?.subdomain;
  const portalUrl = subdomain ? getPortalUrl(subdomain) : null;

  useEffect(() => {
    if (portalUrl) {
      // Replaced, so Back doesn't land here and open the portal again.
      window.location.replace(portalUrl);
    }
  }, [portalUrl]);

  if (!session) {
    return <Navigate replace to={PATHS.signIn} />;
  }

  if (!subdomain) {
    return <Navigate replace to={PATHS.createAccountSetup} />;
  }

  if (portalUrl) {
    return null;
  }

  return (
    <FormPage title='Your portal' titleId='portal-title'>
      <Typography component='p'>
        This would open the portal for {subdomain}. No portal is connected to
        this version of the site.
      </Typography>
    </FormPage>
  );
};
