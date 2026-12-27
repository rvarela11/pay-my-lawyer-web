import { Button } from '@mui/material';
import type { Ref } from 'react';
import { Link as RouterLink } from 'react-router';
import { FormPage } from '@/components/FormPage/FormPage.tsx';
import { PATHS } from '@/routes/paths.ts';

type Props = {
  titleRef: Ref<HTMLHeadingElement>;
};

export const PasswordUpdated = ({ titleRef }: Props) => (
  <FormPage
    title='Password updated'
    titleId='password-updated-title'
    titleRef={titleRef}
  >
    <Button
      component={RouterLink}
      fullWidth
      size='large'
      to={PATHS.signIn}
      variant='contained'
    >
      Sign in
    </Button>
  </FormPage>
);
