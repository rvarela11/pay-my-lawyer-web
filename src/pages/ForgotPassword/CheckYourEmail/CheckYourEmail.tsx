import { Alert, Link, Typography } from '@mui/material';
import { useEffect, useRef } from 'react';
import { Link as RouterLink } from 'react-router';
import { FormPage } from '@/components/FormPage/FormPage.tsx';
import { PATHS } from '@/routes/paths.ts';
import styles from './CheckYourEmail.module.css';

type Props = {
  email: string;
  onUseDifferentEmail: () => void;
};

export const CheckYourEmail = ({ email, onUseDifferentEmail }: Props) => {
  const alertRef = useRef<HTMLDivElement>(null);

  // This replaces the form, which drops focus to <body>, so move it to the message (WCAG 2.4.3).
  useEffect(() => {
    alertRef.current?.focus();
  }, []);

  return (
    <FormPage
      alert={
        <Alert
          className={styles.alert}
          ref={alertRef}
          severity='success'
          tabIndex={-1}
        >
          Reset link sent to {email}
        </Alert>
      }
      title='Check your email'
      titleId='check-your-email-title'
    >
      <Typography component='p'>
        Nothing yet? Check your spam folder, or{' '}
        <Link
          className={styles.differentEmail}
          component='button'
          type='button'
          underline='always'
          onClick={onUseDifferentEmail}
        >
          use a different email
        </Link>
        .
      </Typography>
      <Link
        className={styles.signIn}
        component={RouterLink}
        to={PATHS.signIn}
        underline='always'
      >
        Back to sign in
      </Link>
    </FormPage>
  );
};
