import { Button } from '@mui/material';
import type { Ref } from 'react';
import { Link as RouterLink } from 'react-router';
import { FormPage } from '@/components/FormPage/FormPage.tsx';
import { PATHS } from '@/routes/paths.ts';

type Props = {
  titleRef: Ref<HTMLHeadingElement>;
};

export const LinkExpired = ({ titleRef }: Props) => (
  <FormPage
    title='This link no longer works'
    titleId='link-expired-title'
    titleRef={titleRef}
  >
    <Button
      component={RouterLink}
      fullWidth
      size='large'
      to={PATHS.forgotPassword}
      variant='contained'
    >
      Send a new link
    </Button>
  </FormPage>
);
