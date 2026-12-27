import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Button, Stack } from '@mui/material';
import { useEffect, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useLocation } from 'react-router';
import { FormPage } from '@/components/FormPage/FormPage.tsx';
import { PasswordField } from '@/components/PasswordField/PasswordField.tsx';
import { FIELDS } from './fields.ts';
import { LinkExpired } from './LinkExpired/LinkExpired.tsx';
import { PasswordUpdated } from './PasswordUpdated/PasswordUpdated.tsx';
import { submitResetPassword } from './submitResetPassword.ts';
import {
  PASSWORD_MIN_LENGTH,
  RESET_PASSWORD_DEFAULTS,
  type ResetPasswordValues,
  resetPasswordSchema,
} from './validation.ts';

const SERVER_ERROR_MESSAGE =
  'We could not save your new password. Try again later.';

export const ResetPassword = () => {
  const alertRef = useRef<HTMLDivElement>(null);
  const [isUpdated, setIsUpdated] = useState(false);
  const { hash } = useLocation();
  // Kept as the token, not a flag, so opening a newer link in the same tab shows the form again.
  const [rejectedToken, setRejectedToken] = useState('');
  const titleRef = useRef<HTMLHeadingElement>(null);

  const {
    control,
    formState: { errors, isSubmitting },
    handleSubmit,
    setError,
  } = useForm<ResetPasswordValues>({
    defaultValues: RESET_PASSWORD_DEFAULTS,
    mode: 'onTouched',
    resolver: zodResolver(resetPasswordSchema),
    reValidateMode: 'onChange',
  });

  const serverError = errors.root?.serverError;
  // The token comes after the # so the browser never sends it to the web server.
  const token = new URLSearchParams(hash.slice(1)).get('token') ?? '';

  const handleResetPassword = async (values: ResetPasswordValues) => {
    try {
      const { status } = await submitResetPassword({ ...values, token });

      if (status === 200) {
        setIsUpdated(true);
      } else if (status === 401) {
        setRejectedToken(token);
      } else {
        setError('root.serverError', { message: SERVER_ERROR_MESSAGE });
      }
    } catch {
      setError('root.serverError', { message: SERVER_ERROR_MESSAGE });
    }
  };

  // The loading button is disabled while submitting, which drops focus to <body>.
  // After a server error, move focus to the alert so keyboard users continue from there (WCAG 2.4.3).
  // An effect is needed because the alert only renders after setError, so the ref is null in the handler.
  useEffect(() => {
    if (serverError) {
      alertRef.current?.focus();
    }
  }, [serverError]);

  // The result replaces the form, which also drops focus, so move it to the new heading.
  useEffect(() => {
    if (isUpdated || rejectedToken) {
      titleRef.current?.focus();
    }
  }, [isUpdated, rejectedToken]);

  if (isUpdated) {
    return <PasswordUpdated titleRef={titleRef} />;
  }

  if (!token || token === rejectedToken) {
    return <LinkExpired titleRef={titleRef} />;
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
      title='Choose a new password'
      titleId='reset-password-title'
    >
      <Stack
        component='form'
        noValidate
        spacing={3}
        useFlexGap
        onSubmit={handleSubmit(handleResetPassword)}
      >
        <Controller
          control={control}
          name={FIELDS.password}
          render={({ field: { ref, ...field }, fieldState: { error } }) => (
            <PasswordField
              {...field}
              autoComplete='new-password'
              error={!!error}
              fullWidth
              helperText={
                error?.message ?? `At least ${PASSWORD_MIN_LENGTH} characters`
              }
              inputRef={ref}
              label='New password'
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
          Save password
        </Button>
      </Stack>
    </FormPage>
  );
};
