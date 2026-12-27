import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Button, Link, Stack, TextField } from '@mui/material';
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Controller, useForm } from 'react-hook-form';
import { Link as RouterLink } from 'react-router';
import { FormPage } from '@/components/FormPage/FormPage.tsx';
import { PATHS } from '@/routes/paths.ts';
import { CheckYourEmail } from './CheckYourEmail/CheckYourEmail.tsx';
import { FIELDS } from './fields.ts';
import styles from './ForgotPassword.module.css';
import { submitForgotPassword } from './submitForgotPassword.ts';
import {
  FORGOT_PASSWORD_DEFAULTS,
  type ForgotPasswordValues,
  forgotPasswordSchema,
} from './validation.ts';

const SERVER_ERROR_MESSAGE =
  'We could not send the reset link. Try again later.';

export const ForgotPassword = () => {
  const alertRef = useRef<HTMLDivElement>(null);
  const [sentTo, setSentTo] = useState('');

  const {
    control,
    formState: { errors, isSubmitting },
    handleSubmit,
    setError,
    setFocus,
  } = useForm<ForgotPasswordValues>({
    defaultValues: FORGOT_PASSWORD_DEFAULTS,
    mode: 'onTouched',
    resolver: zodResolver(forgotPasswordSchema),
    reValidateMode: 'onChange',
  });

  const serverError = errors.root?.serverError;

  const handleForgotPassword = async (values: ForgotPasswordValues) => {
    try {
      const { status } = await submitForgotPassword(values);

      if (status === 200) {
        setSentTo(values.email);
      } else {
        setError('root.serverError', { message: SERVER_ERROR_MESSAGE });
      }
    } catch {
      setError('root.serverError', { message: SERVER_ERROR_MESSAGE });
    }
  };

  // The form has to be back on the page before its field can take focus.
  const handleUseDifferentEmail = () => {
    flushSync(() => setSentTo(''));
    setFocus(FIELDS.email, { shouldSelect: true });
  };

  // The loading button is disabled while submitting, which drops focus to <body>.
  // After a server error, move focus to the alert so keyboard users continue from there (WCAG 2.4.3).
  // An effect is needed because the alert only renders after setError, so the ref is null in the handler.
  useEffect(() => {
    if (serverError) {
      alertRef.current?.focus();
    }
  }, [serverError]);

  if (sentTo) {
    return (
      <CheckYourEmail
        email={sentTo}
        onUseDifferentEmail={handleUseDifferentEmail}
      />
    );
  }

  return (
    <FormPage
      alert={
        serverError && (
          <Alert ref={alertRef} severity='error' tabIndex={-1}>
            {serverError.message}
          </Alert>
        )
      }
      subtitle="We'll email you a reset link."
      title='Reset your password'
      titleId='forgot-password-title'
    >
      <Stack
        component='form'
        noValidate
        spacing={3}
        useFlexGap
        onSubmit={handleSubmit(handleForgotPassword)}
      >
        <Controller
          control={control}
          name={FIELDS.email}
          render={({ field: { ref, ...field }, fieldState: { error } }) => (
            <TextField
              {...field}
              autoComplete='email'
              error={!!error}
              fullWidth
              helperText={error?.message}
              inputRef={ref}
              label='Email'
              type='email'
            />
          )}
        />
        <Button
          fullWidth
          loading={isSubmitting}
          loadingPosition='start'
          size='large'
          type='submit'
          variant='contained'
        >
          Send reset link
        </Button>
        <Link
          className={styles.signIn}
          component={RouterLink}
          to={PATHS.signIn}
          underline='always'
        >
          Back to sign in
        </Link>
      </Stack>
    </FormPage>
  );
};
