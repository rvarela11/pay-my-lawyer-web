import { Stack, Typography } from '@mui/material';
import type { ReactNode, Ref } from 'react';
import { Container } from '../Container/Container.tsx';
import styles from './FormPage.module.css';
import { Section } from '../Section/Section.tsx';

type Props = {
  alert?: ReactNode;
  children: ReactNode;
  subtitle?: ReactNode;
  title: string;
  titleId: string;
  titleRef?: Ref<HTMLHeadingElement>;
};

// The narrow page around Sign in, Create account, Forgot password and Reset password: heading, an optional line under it, an optional alert, then the form.
export const FormPage = ({
  alert,
  children,
  subtitle,
  title,
  titleId,
  titleRef,
}: Props) => (
  <Section aria-labelledby={titleId} spacing='form'>
    <Container size='narrow'>
      <Stack spacing={1} useFlexGap>
        <Typography
          component='h1'
          id={titleId}
          ref={titleRef}
          tabIndex={titleRef ? -1 : undefined}
          variant='h4'
        >
          {title}
        </Typography>
        {subtitle && <Typography component='p'>{subtitle}</Typography>}
      </Stack>
      <Stack className={styles.body} spacing={3} useFlexGap>
        {alert}
        {children}
      </Stack>
    </Container>
  </Section>
);
