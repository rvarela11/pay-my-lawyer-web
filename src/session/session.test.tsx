import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axios from 'axios';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/App.tsx';
import { SetupGuard } from '@/components/SetupGuard/SetupGuard.tsx';
import { createSampleError } from '@/mocks/createSampleError.ts';
import { createSampleSession } from '@/mocks/createSampleSession.ts';
import { CreateAccount } from '@/pages/CreateAccount/CreateAccount.tsx';
import { Portal } from '@/pages/Portal/Portal.tsx';
import { SignIn } from '@/pages/SignIn/SignIn.tsx';
import { SignOut } from '@/pages/SignOut.tsx';
import { PATHS } from '@/routes/paths.ts';
import { isSignedIn, saveSession } from './session.ts';

const SIX_HOURS_MS = 6 * 60 * 60 * 1000;

// The browser saves it first, then tells the other tabs.
const changeInAnotherTab = (stored: string | null) => {
  if (stored) {
    localStorage.setItem('pml-session', stored);
  } else {
    localStorage.removeItem('pml-session');
  }

  window.dispatchEvent(new StorageEvent('storage', { key: 'pml-session' }));
};

const renderApp = (path: string) => {
  const router = createMemoryRouter(
    [
      {
        children: [
          { element: <h1>Home</h1>, path: PATHS.home },
          { element: <CreateAccount />, path: PATHS.createAccount },
          { element: <Portal />, path: PATHS.portal },
          { element: <SignIn />, path: PATHS.signIn },
          { element: <SignOut />, path: PATHS.signOut },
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
            element: <SetupGuard />,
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

const stubPortal = () => {
  const replace = vi.fn();
  vi.stubEnv('VITE_PORTAL_URL', 'https://{subdomain}.example.com/login');
  vi.stubGlobal('location', { replace });

  return replace;
};

const findHeading = (name: string) =>
  screen.findByRole('heading', { level: 1, name }, { timeout: 3000 });

describe('staying signed in', () => {
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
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
    expect(
      screen.queryByRole('button', { name: 'Go to your portal' }),
    ).not.toBeInTheDocument();
  });

  it('opens the portal after signing in to a firm that has one', async () => {
    const { user } = renderApp(PATHS.signIn);

    await user.type(screen.getByLabelText('Email'), 'demo@example.com');
    await user.type(screen.getByLabelText('Password'), 'password1');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await findHeading('Your portal')).toBeInTheDocument();
    expect(screen.getByText(/the portal for demo\./)).toBeInTheDocument();
  });

  it("goes straight to the firm's address, with the button still loading", async () => {
    const replace = stubPortal();
    const { router, user } = renderApp(PATHS.signIn);
    const button = screen.getByRole('button', { name: 'Sign in' });

    await user.type(screen.getByLabelText('Email'), 'demo@example.com');
    await user.type(screen.getByLabelText('Password'), 'password1');
    await user.click(button);

    await waitFor(
      () =>
        expect(replace).toHaveBeenCalledExactlyOnceWith(
          'https://demo.example.com/login',
        ),
      { timeout: 3000 },
    );
    expect(router.state.location.pathname).toBe(PATHS.signIn);
    expect(button).toBeDisabled();
  });

  it.each([
    ['someone with a portal', createSampleSession('demo')],
    ['someone who is not signed in', null],
  ])('the sign-out address shows Sign in to %s', async (_, session) => {
    if (session) {
      saveSession(session);
    }

    const { router } = renderApp(PATHS.signOut);

    expect(await findHeading('Sign in')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sign in' })).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Go to your portal' }),
    ).not.toBeInTheDocument();
    expect(isSignedIn()).toBe(false);
    expect(router.state.historyAction).toBe('REPLACE');
  });

  it("opens the firm's own address when there is one", async () => {
    const replace = stubPortal();
    saveSession(createSampleSession('demo'));
    renderApp(PATHS.portal);

    await waitFor(() =>
      expect(replace).toHaveBeenCalledExactlyOnceWith(
        'https://demo.example.com/login',
      ),
    );
  });

  it('sends setup to the portal when the firm has one', async () => {
    saveSession(createSampleSession('demo'));
    renderApp(PATHS.setupBusiness);

    expect(await findHeading('Your portal')).toBeInTheDocument();
  });

  it.each([
    ['Sign in when nobody is signed in', null, 'Sign in'],
    ['setup without one', createSampleSession(), 'Account setup'],
  ])('sends the portal page to %s', async (_, session, heading) => {
    if (session) {
      saveSession(session);
    }

    renderApp(PATHS.portal);

    expect(await findHeading(heading)).toBeInTheDocument();
  });

  it('shows the portal page from the header when there is no portal to open', async () => {
    saveSession(createSampleSession('demo'));
    const { user } = renderApp(PATHS.home);

    await user.click(screen.getByRole('button', { name: 'Go to your portal' }));

    expect(await findHeading('Your portal')).toBeInTheDocument();
  });

  describe('with a one-time code', () => {
    const openFromHeader = async () => {
      const { user } = renderApp(PATHS.home);
      await user.click(
        screen.getByRole('button', { name: 'Go to your portal' }),
      );
    };

    const openFromMobileMenu = async () => {
      const { user } = renderApp(PATHS.home);
      await user.click(screen.getByRole('button', { name: 'Menu' }));
      // The open menu hides the header, so this finds the menu's own button.
      await user.click(
        screen.getByRole('button', { name: 'Go to your portal' }),
      );
    };

    const openPortalPage = () => {
      renderApp(PATHS.portal);
    };

    it.each([
      ['the header', openFromHeader],
      ['the mobile menu', openFromMobileMenu],
      ['the portal page', openPortalPage],
    ])('opens the portal from %s', async (_, open) => {
      const replace = stubPortal();
      vi.stubEnv('VITE_API_URL', 'http://api.test');
      const request = vi
        .spyOn(axios, 'request')
        .mockResolvedValue({ data: { code: 'abc' } });
      saveSession(createSampleSession('demo'));

      await open();

      await waitFor(() =>
        expect(replace).toHaveBeenCalledExactlyOnceWith(
          'https://demo.example.com/login#handoff=abc',
        ),
      );
      expect(request).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({
          headers: { Authorization: 'Bearer sample-token' },
          method: 'POST',
          url: '/api/auth/portal-handoff',
        }),
      );
    });

    it('adds the code after signing in', async () => {
      const replace = stubPortal();
      vi.stubEnv('VITE_API_URL', 'http://api.test');
      vi.spyOn(axios, 'request')
        .mockResolvedValueOnce({ data: createSampleSession('demo') })
        .mockResolvedValueOnce({ data: { code: 'abc' } });
      const { user } = renderApp(PATHS.signIn);

      await user.type(screen.getByLabelText('Email'), 'demo@example.com');
      await user.type(screen.getByLabelText('Password'), 'password1');
      await user.click(screen.getByRole('button', { name: 'Sign in' }));

      await waitFor(() =>
        expect(replace).toHaveBeenCalledExactlyOnceWith(
          'https://demo.example.com/login#handoff=abc',
        ),
      );
    });

    it.each([401, 500])(
      "opens the portal without one when it can't be created (%i)",
      async (status) => {
        const replace = stubPortal();
        vi.stubEnv('VITE_API_URL', 'http://api.test');
        vi.spyOn(axios, 'request').mockRejectedValue(createSampleError(status));
        saveSession(createSampleSession('demo'));

        await openFromHeader();

        await waitFor(() =>
          expect(replace).toHaveBeenCalledExactlyOnceWith(
            'https://demo.example.com/login',
          ),
        );
      },
    );
  });

  it('follows another tab signing in and out', () => {
    renderApp(PATHS.home);

    act(() => {
      changeInAnotherTab(JSON.stringify(createSampleSession('demo')));
    });

    expect(
      screen.getByRole('button', { name: 'Go to your portal' }),
    ).toBeInTheDocument();

    act(() => {
      changeInAnotherTab(null);
    });

    expect(screen.getByRole('link', { name: 'Sign in' })).toBeInTheDocument();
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
      JSON.stringify({
        expiresAt: '2026-01-01T00:00:00.000Z',
        subdomain: null,
        token: 'old',
      }),
    ],
    ["what's stored isn't a session", '{"token":'],
  ])('sends setup to Sign in when %s', async (_, stored) => {
    if (stored) {
      localStorage.setItem('pml-session', stored);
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

  describe('telling the API', () => {
    const signOutFromHeader = async () => {
      const { user } = renderApp(PATHS.home);
      await user.click(screen.getByRole('button', { name: 'Sign out' }));
    };

    const openSignOutAddress = () => {
      renderApp(PATHS.signOut);
    };

    it.each([
      ['the header', signOutFromHeader],
      ['the sign-out address', openSignOutAddress],
    ])('ends the sign-in from %s', async (_, signOut) => {
      vi.stubEnv('VITE_API_URL', 'http://api.test');
      const request = vi
        .spyOn(axios, 'request')
        .mockResolvedValue({ data: '' });
      saveSession(createSampleSession('demo'));

      await signOut();

      expect(await findHeading('Sign in')).toBeInTheDocument();
      expect(request).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({
          headers: { Authorization: 'Bearer sample-token' },
          method: 'POST',
          url: '/api/auth/sign-out',
        }),
      );
    });

    it.each([
      ["doesn't answer", () => new Promise<never>(() => {})],
      ['fails', () => Promise.reject(createSampleError(500))],
    ])('still signs out here when the API %s', async (_, answer) => {
      vi.stubEnv('VITE_API_URL', 'http://api.test');
      vi.spyOn(axios, 'request').mockImplementation(answer);
      saveSession(createSampleSession('demo'));

      await signOutFromHeader();

      expect(await findHeading('Sign in')).toBeInTheDocument();
      await waitFor(() => expect(isSignedIn()).toBe(false));
    });

    it('sends nothing when nobody is signed in', async () => {
      vi.stubEnv('VITE_API_URL', 'http://api.test');
      const request = vi.spyOn(axios, 'request');

      openSignOutAddress();

      expect(await findHeading('Sign in')).toBeInTheDocument();
      expect(request).not.toHaveBeenCalled();
    });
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
