import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PATHS } from '@/routes/paths.ts';
import { ResetPassword } from './ResetPassword.tsx';
import { DELAY_MS } from './submitResetPassword.ts';

const PASSWORD = 'correct horse';

const linkTo = (token: string) => `${PATHS.resetPassword}#token=${token}`;

const renderPage = (address: string) => {
  const router = createMemoryRouter(
    [{ element: <ResetPassword />, path: PATHS.resetPassword }],
    { initialEntries: [address] },
  );
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

  render(<RouterProvider router={router} />);

  return { router, user };
};

const savePassword = async (
  { user }: ReturnType<typeof renderPage>,
  password: string,
) => {
  await user.type(screen.getByLabelText('New password'), password);
  await user.click(screen.getByRole('button', { name: 'Save password' }));
  await vi.advanceTimersByTimeAsync(DELAY_MS);
};

describe('ResetPassword', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows the password rule, then asks for a password when it is empty', async () => {
    const { user } = renderPage(linkTo('abc'));
    const password = screen.getByLabelText('New password');

    expect(password).toHaveAccessibleDescription('At least 8 characters');

    await user.click(screen.getByRole('button', { name: 'Save password' }));

    expect(password).toHaveAccessibleDescription('New password is required');
    expect(password).toHaveFocus();
  });

  it('rejects a short password', async () => {
    const page = renderPage(linkTo('abc'));

    await savePassword(page, 'short');

    expect(screen.getByLabelText('New password')).toHaveAccessibleDescription(
      'Use at least 8 characters',
    );
  });

  it('confirms the new password and links to Sign in', async () => {
    const page = renderPage(linkTo('abc'));

    await savePassword(page, PASSWORD);

    const title = await screen.findByRole('heading', {
      name: 'Password updated',
    });
    await waitFor(() => expect(title).toHaveFocus());
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute(
      'href',
      PATHS.signIn,
    );
  });

  it('offers a new link when the link has expired', async () => {
    const page = renderPage(linkTo('expired'));

    await savePassword(page, PASSWORD);

    const title = await screen.findByRole('heading', {
      name: 'This link no longer works',
    });
    await waitFor(() => expect(title).toHaveFocus());
    expect(
      screen.getByRole('link', { name: 'Send a new link' }),
    ).toHaveAttribute('href', PATHS.forgotPassword);
  });

  it('shows the form again when a newer link opens in the same tab', async () => {
    const page = renderPage(linkTo('expired'));

    await savePassword(page, PASSWORD);
    await screen.findByRole('heading', { name: 'This link no longer works' });
    await act(() => page.router.navigate(linkTo('abc')));

    expect(
      screen.getByRole('heading', { name: 'Choose a new password' }),
    ).toBeInTheDocument();
  });

  it('offers a new link right away when the link has no token', () => {
    renderPage(PATHS.resetPassword);

    expect(
      screen.getByRole('heading', { name: 'This link no longer works' }),
    ).toBeInTheDocument();
  });

  it('shows an alert, focuses it and keeps the password when saving fails', async () => {
    const page = renderPage(linkTo('error'));

    await savePassword(page, PASSWORD);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(
      'We could not save your new password. Try again later.',
    );
    await waitFor(() => expect(alert).toHaveFocus());
    expect(screen.getByLabelText('New password')).toHaveValue(PASSWORD);
  });
});
