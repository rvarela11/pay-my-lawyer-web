import { Button, type ButtonProps } from '@mui/material';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { PATHS } from '@/routes/paths.ts';
import { getSession } from '@/session/session.ts';
import { openPortal } from '@/utils/openPortal.ts';

type Props = Pick<ButtonProps, 'fullWidth' | 'size'> & {
  // Called when the portal page opens on this site instead of the firm's portal.
  onNavigate?: () => void;
};

export const PortalButton = ({ onNavigate, ...rest }: Props) => {
  const [isOpening, setIsOpening] = useState(false);
  const navigate = useNavigate();

  const handleClick = async () => {
    const subdomain = getSession()?.subdomain;

    if (subdomain) {
      setIsOpening(true);
      await openPortal(subdomain);
      setIsOpening(false);
    }

    onNavigate?.();
    await navigate(PATHS.portal);
  };

  return (
    <Button
      {...rest}
      color='secondary'
      loading={isOpening}
      loadingPosition='start'
      onClick={handleClick}
      variant='contained'
    >
      Go to your portal
    </Button>
  );
};
