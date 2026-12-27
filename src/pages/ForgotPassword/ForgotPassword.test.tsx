import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PATHS } from '@/routes/paths.ts';
import { ForgotPassword } from './ForgotPassword.tsx';
import { DELAY_MS } from './submitForgotPassword.ts';

const renderPage = () => {
  const router = createMemoryRouter(
    [{ element: <ForgotPassword />, path: PATHS.forgotPassword }],
    { initialEntries: [PATHS.forgotPassword] },
  );
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

  render(<RouterProvider router={router} />);

  return {
    email: screen.getByLabelText('Email'),
    submit: screen.getByRole('button', { name: 'Send reset link' }),
    user,
  };
};

const sendLink = async (
  { email, submit, user }: ReturnType<typeof renderPage>,
  address: string,
) => {
  await user.type(email, address);
  await user.click(submit);
  await vi.advanceTimersByTimeAsync(DELAY_MS);
};

describe('ForgotPassword', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('asks for an email and focuses the field when it is empty', async () => {
    const { email, submit, user } = renderPage();

    await user.click(submit);

    expect(email).toHaveAccessibleDescription('Email is required');
    expect(email).toHaveFocus();
  });

  it('rejects an invalid email', async () => {
    const { email, submit, user } = renderPage();

    await user.type(email, 'me');
    await user.click(submit);

    expect(email).toHaveAccessibleDescription('Enter a valid email');
  });

  it('confirms where the link was sent and moves focus to the message', async () => {
    await sendLink(renderPage(), 'lawyer@example.com');

    expect(
      await screen.findByRole('heading', { name: 'Check your email' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Reset link sent to lawyer@example.com',
    );
    await waitFor(() => expect(screen.getByRole('alert')).toHaveFocus());
  });

  it('goes back to the form with the email filled in and focused', async () => {
    const page = renderPage();

    await sendLink(page, 'lawyr@example.com');
    await page.user.click(
      await screen.findByRole('button', { name: 'use a different email' }),
    );

    expect(screen.getByLabelText('Email')).toHaveValue('lawyr@example.com');
    expect(screen.getByLabelText('Email')).toHaveFocus();
  });

  it('shows an alert, focuses it and keeps the email when sending fails', async () => {
    const page = renderPage();

    await sendLink(page, 'error@example.com');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(
      'We could not send the reset link. Try again later.',
    );
    await waitFor(() => expect(alert).toHaveFocus());
    expect(page.email).toHaveValue('error@example.com');
  });

  it('links back to Sign in from both screens', async () => {
    const page = renderPage();

    expect(
      screen.getByRole('link', { name: 'Back to sign in' }),
    ).toHaveAttribute('href', PATHS.signIn);

    await sendLink(page, 'lawyer@example.com');
    await screen.findByRole('heading', { name: 'Check your email' });

    expect(
      screen.getByRole('link', { name: 'Back to sign in' }),
    ).toHaveAttribute('href', PATHS.signIn);
  });
});
