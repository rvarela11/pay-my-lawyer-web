import { Alert, InputAdornment, Stack, Typography } from '@mui/material';
import { useEffect, useId, useRef } from 'react';
import { useFormState, useWatch } from 'react-hook-form';
import { FormTextField } from '@/pages/CreateAccountSetup/components/form/FormTextField/FormTextField.tsx';
import { SETUP_FIELDS } from '@/pages/CreateAccountSetup/fields.ts';
import { useSetupContext } from '@/pages/CreateAccountSetup/hooks/useSetupContext.ts';
import {
  getPortalAddress,
  PORTAL_DOMAIN,
} from '@/pages/CreateAccountSetup/portalAddress.ts';
import type { SetupValues } from '@/pages/CreateAccountSetup/validation.ts';
import { toLowerCase } from '@/utils/toLowerCase.ts';
import styles from './SubdomainScreen.module.css';

const EXAMPLE_SUBDOMAIN = 'yourfirm';

export const SubdomainScreen = () => {
  const subdomain = useWatch<SetupValues, typeof SETUP_FIELDS.subdomain>({
    name: SETUP_FIELDS.subdomain,
  });
  const { errors } = useFormState<SetupValues>({
    name: SETUP_FIELDS.subdomain,
  });
  const { isSubmitting, submitError } = useSetupContext();
  const alertRef = useRef<HTMLDivElement>(null);
  const fieldId = useId();
  const previewId = useId();
  // An aria-describedby here replaces MUI's, so it names MUI's helper text (`${id}-helper-text`) itself while an
  // error shows, then the preview, which also tells screen readers the address ends in the domain.
  const describedBy = [errors.subdomain && `${fieldId}-helper-text`, previewId]
    .filter(Boolean)
    .join(' ');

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
        id={fieldId}
        label='Portal address'
        name={SETUP_FIELDS.subdomain}
        // Read-only, not disabled, while the name is checked: it keeps focus, and the name can't change under
        // the check.
        slotProps={{
          htmlInput: {
            'aria-describedby': describedBy,
            autoCapitalize: 'none',
            readOnly: isSubmitting,
            spellCheck: false,
          },
          input: {
            endAdornment: (
              <InputAdornment className={styles.domain} position='end'>
                .{PORTAL_DOMAIN}
              </InputAdornment>
            ),
          },
        }}
      />
      <Stack id={previewId} useFlexGap>
        <Typography component='p' variant='body2'>
          Clients pay and sign in at:
        </Typography>
        <Typography className={styles.address} component='p'>
          {getPortalAddress(subdomain.trim() || EXAMPLE_SUBDOMAIN)}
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
