import { Alert, Stack, Typography } from '@mui/material';
import { useEffect, useRef } from 'react';
import { useWatch } from 'react-hook-form';
import { FormTextField } from '@/pages/CreateAccountSetup/components/form/FormTextField/FormTextField.tsx';
import { SETUP_FIELDS } from '@/pages/CreateAccountSetup/fields.ts';
import { useSetupContext } from '@/pages/CreateAccountSetup/hooks/useSetupContext.ts';
import { getPortalAddress } from '@/pages/CreateAccountSetup/portalAddress.ts';
import type { SetupValues } from '@/pages/CreateAccountSetup/validation.ts';
import { toLowerCase } from '@/utils/toLowerCase.ts';
import styles from './PortalAddressScreen.module.css';

const EXAMPLE_PORTAL_ADDRESS = 'yourfirm';

export const PortalAddressScreen = () => {
  const portalAddress = useWatch<
    SetupValues,
    typeof SETUP_FIELDS.portalAddress
  >({
    name: SETUP_FIELDS.portalAddress,
  });
  const { isSubmitting, submitError } = useSetupContext();
  const alertRef = useRef<HTMLDivElement>(null);

  // The loading button is disabled while checking, which drops focus to <body>. After a failed check or
  // send, move focus to the alert so keyboard and screen reader users hear it (WCAG 2.4.3).
  useEffect(() => {
    if (submitError) {
      alertRef.current?.focus();
    }
  }, [submitError]);

  return (
    <Stack spacing={3} useFlexGap>
      {/* A note, not MUI's default alert role, which would interrupt screen readers as the screen opens. */}
      <Alert role='note' severity='warning'>
        The portal address can&apos;t be changed once it&apos;s created.
      </Alert>
      <FormTextField
        autoComplete='off'
        format={toLowerCase}
        label='Portal address'
        name={SETUP_FIELDS.portalAddress}
        // Read-only, not disabled, while the name is checked: it keeps focus, and the name can't change under
        // the check.
        slotProps={{
          htmlInput: {
            autoCapitalize: 'none',
            readOnly: isSubmitting,
            spellCheck: false,
          },
        }}
      />
      <Stack useFlexGap>
        <Typography component='p' variant='body2'>
          Clients pay and sign in at:
        </Typography>
        <Typography className={styles.address} component='p'>
          {getPortalAddress(portalAddress.trim() || EXAMPLE_PORTAL_ADDRESS)}
        </Typography>
      </Stack>
      {submitError && (
        <Alert ref={alertRef} severity='error' tabIndex={-1}>
          {submitError}
        </Alert>
      )}
    </Stack>
  );
};
