import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/App.tsx';
import { RequireSession } from '@/components/RequireSession/RequireSession.tsx';
import { createSampleSession } from '@/mocks/createSampleSession.ts';
import { CreateAccount } from '@/pages/CreateAccount/CreateAccount.tsx';
import { SignIn } from '@/pages/SignIn/SignIn.tsx';
import { PATHS } from '@/routes/paths.ts';
import { saveSession } from './session.ts';

const SIX_HOURS_MS = 6 * 60 * 60 * 1000;

const renderApp = (path: string) => {
  const router = createMemoryRouter(
    [
      {
        children: [
          { element: <h1>Home</h1>, path: PATHS.home },
          { element: <CreateAccount />, path: PATHS.createAccount },
          { element: <SignIn />, path: PATHS.signIn },
          {
            children: [
              {
                element: <h1>Choose a provider</h1>,
                path: PATHS.setupProvider,
              },
              { element: <h1>Business</h1>, path: PATHS.setupBusiness },
              {
                element: <h1>Account setup</h1>,
                path: PATHS.createAccountSetup,
              },
            ],
            element: <RequireSession />,
          },
        ],
        element: <App />,
      },
    ],
    { initialEntries: [path] },
  );

  render(<RouterProvider router={router} />);

  return { router, user: userEvent.setup() };
};

const findHeading = (name: string) =>
  screen.findByRole('heading', { level: 1, name }, { timeout: 3000 });

describe('staying signed in', () => {
  afterEach(() => {
    sessionStorage.clear();
    vi.useRealTimers();
  });

  it.each([
    ['Sign in', PATHS.signIn],
    ['Create account', PATHS.createAccount],
  ])('%s opens account setup and shows Sign out', async (button, path) => {
    const { user } = renderApp(path);

    await user.type(screen.getByLabelText('Email'), 'lawyer@example.com');
    await user.type(screen.getByLabelText('Password'), 'password1');
    await user.click(screen.getByRole('button', { name: button }));

    expect(await findHeading('Account setup')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Sign out' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Sign in' }),
    ).not.toBeInTheDocument();
  });

  it('stays signed in when the page is opened again', async () => {
    saveSession(createSampleSession());
    renderApp(PATHS.setupBusiness);

    expect(await findHeading('Business')).toBeInTheDocument();
  });

  it.each([
    ['nobody is signed in', null],
    [
      'the session has expired',
      JSON.stringify({ expiresAt: '2026-01-01T00:00:00.000Z', token: 'old' }),
    ],
    ["what's stored isn't a session", '{"token":'],
  ])('sends setup to Sign in when %s', async (_, stored) => {
    if (stored) {
      sessionStorage.setItem('pml-session', stored);
    }

    renderApp(PATHS.setupBusiness);

    expect(await findHeading('Sign in')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Sign out' }),
    ).not.toBeInTheDocument();
  });

  it('keeps someone in setup when the session expires there', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    saveSession(createSampleSession());
    const { router } = renderApp(PATHS.setupProvider);

    await findHeading('Choose a provider');
    vi.setSystemTime(Date.now() + SIX_HOURS_MS);
    await router.navigate(PATHS.setupBusiness);

    expect(await findHeading('Business')).toBeInTheDocument();
  });

  it('signs out to Sign in, and setup is closed again', async () => {
    saveSession(createSampleSession());
    const { router, user } = renderApp(PATHS.setupProvider);

    await user.click(await screen.findByRole('button', { name: 'Sign out' }));

    expect(await findHeading('Sign in')).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Sign in' })).toBeVisible();
    await waitFor(() => expect(screen.getByRole('main')).toHaveFocus());

    await router.navigate(PATHS.setupProvider);

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(PATHS.signIn),
    );
    expect(await findHeading('Sign in')).toBeInTheDocument();
  });

  it('signs out from the mobile menu', async () => {
    saveSession(createSampleSession());
    const { user } = renderApp(PATHS.home);

    await user.click(screen.getByRole('button', { name: 'Menu' }));
    // The open menu hides the header, so this finds the menu's own button.
    await user.click(screen.getByRole('button', { name: 'Sign out' }));

    expect(await findHeading('Sign in')).toBeInTheDocument();
  });
});
