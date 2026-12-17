import { Alert, Stack, Typography } from '@mui/material';
import { useWatch } from 'react-hook-form';
import { FormTextField } from '@/pages/CreateAccountSetup/components/form/FormTextField/FormTextField.tsx';
import { SETUP_FIELDS } from '@/pages/CreateAccountSetup/fields.ts';
import { getPortalAddress } from '@/pages/CreateAccountSetup/portalAddress.ts';
import type { SetupValues } from '@/pages/CreateAccountSetup/validation.ts';
import styles from './SubdomainScreen.module.css';

const EXAMPLE_SUBDOMAIN = 'yourfirm';

const toLowerCase = (value: string) => value.toLowerCase();

export const SubdomainScreen = () => {
  const subdomain = useWatch<SetupValues, typeof SETUP_FIELDS.subdomain>({
    name: SETUP_FIELDS.subdomain,
  });

  return (
    <Stack spacing={3} useFlexGap>
      {/* A note, not MUI's default alert role, which would interrupt screen readers as the screen opens. */}
      <Alert role='note' severity='warning'>
        The firm&apos;s portal address can&apos;t be changed once it&apos;s
        created.
      </Alert>
      <FormTextField
        autoComplete='off'
        format={toLowerCase}
        label='Subdomain'
        name={SETUP_FIELDS.subdomain}
        slotProps={{ htmlInput: { autoCapitalize: 'none', spellCheck: false } }}
      />
      <Stack useFlexGap>
        <Typography component='p' variant='body2'>
          Portal address:
        </Typography>
        <Typography className={styles.address} component='p'>
          {getPortalAddress(subdomain.trim() || EXAMPLE_SUBDOMAIN)}
        </Typography>
      </Stack>
    </Stack>
  );
};
