import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSampleSession } from '@/mocks/createSampleSession.ts';
import { PATHS } from '@/routes/paths.ts';
import { SignIn } from './SignIn.tsx';
import { DELAY_MS } from './submitSignIn.ts';

const API_URL = 'http://api.test';

const renderPage = () => {
  const router = createMemoryRouter(
    [
      { element: <SignIn />, path: PATHS.signIn },
      { element: <h1>Account setup</h1>, path: PATHS.createAccountSetup },
    ],
    { initialEntries: [PATHS.signIn] },
  );
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

  render(<RouterProvider router={router} />);

  return {
    email: screen.getByLabelText('Email'),
    password: screen.getByLabelText('Password'),
    submit: screen.getByRole('button', { name: 'Sign in' }),
    user,
  };
};

const signIn = async (
  fields: ReturnType<typeof renderPage>,
  email: string,
  password = 'password1',
) => {
  await fields.user.type(fields.email, email);
  await fields.user.type(fields.password, password);
  await fields.user.click(fields.submit);
  await vi.advanceTimersByTimeAsync(DELAY_MS);
};

describe('SignIn', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    sessionStorage.clear();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('shows a field error on blur and clears it once the value is valid', async () => {
    const { email, password, user } = renderPage();

    await user.click(email);
    await user.click(password);

    expect(email).toHaveAccessibleDescription('Email is required');

    await user.type(email, 'lawyer@example.com');

    expect(screen.queryByText('Email is required')).not.toBeInTheDocument();
  });

  it('rejects an invalid email', async () => {
    const { email, password, user } = renderPage();

    await user.type(email, 'me');
    await user.click(password);

    expect(email).toHaveAccessibleDescription('Enter a valid email');
  });

  it('shows every error and focuses Email when an empty form is submitted', async () => {
    const { email, password, submit, user } = renderPage();

    await user.click(submit);

    expect(email).toHaveAccessibleDescription('Email is required');
    expect(password).toHaveAccessibleDescription('Password is required');
    expect(email).toHaveFocus();
  });

  it('accepts a short password', async () => {
    const fields = renderPage();

    await signIn(fields, 'lawyer@example.com', 'abc');

    expect(
      await screen.findByRole('heading', { name: 'Account setup' }),
    ).toBeInTheDocument();
  });

  it.each([
    ['wrong@example.com', 'Wrong email or password.'],
    ['error@example.com', 'We could not sign you in. Try again later.'],
  ])(
    'shows a focused alert for %s and keeps the values',
    async (address, message) => {
      const fields = renderPage();

      await signIn(fields, address);

      const alert = await screen.findByRole('alert');

      expect(alert).toHaveTextContent(message);
      expect(alert).toHaveFocus();
      expect(fields.email).toHaveValue(address);
      expect(fields.password).toHaveValue('password1');
    },
  );

  it('matches a test email regardless of spaces and capitals', async () => {
    const fields = renderPage();

    await signIn(fields, ' Wrong@Example.com ');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Wrong email or password.',
    );
  });

  it('refocuses the alert with the new message after a second failure', async () => {
    const fields = renderPage();

    await signIn(fields, 'wrong@example.com');
    await screen.findByRole('alert');
    await fields.user.clear(fields.email);
    await fields.user.type(fields.email, 'error@example.com');
    await fields.user.click(fields.submit);
    await vi.advanceTimersByTimeAsync(DELAY_MS);

    const alert = await screen.findByText(
      'We could not sign you in. Try again later.',
    );

    expect(screen.getByRole('alert')).toContainElement(alert);
    expect(screen.getByRole('alert')).toHaveFocus();
  });

  describe('with an API address', () => {
    const stubApi = (fetchMock: typeof fetch) => {
      vi.stubEnv('VITE_API_URL', API_URL);
      vi.stubGlobal('fetch', fetchMock);
    };

    it('sends the email and password, then goes to account setup', async () => {
      const fetchMock = vi
        .fn<typeof fetch>()
        .mockResolvedValue(Response.json(createSampleSession()));
      stubApi(fetchMock);

      await signIn(renderPage(), ' lawyer@example.com ');

      expect(
        await screen.findByRole('heading', { name: 'Account setup' }),
      ).toBeInTheDocument();
      expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
        `${API_URL}/api/auth/sign-in`,
        {
          body: JSON.stringify({
            email: 'lawyer@example.com',
            password: 'password1',
          }),
          headers: new Headers({ 'Content-Type': 'application/json' }),
          method: 'POST',
        },
      );
    });

    it('says when the email or password is wrong', async () => {
      stubApi(
        vi
          .fn<typeof fetch>()
          .mockResolvedValue(Response.json({}, { status: 401 })),
      );

      await signIn(renderPage(), 'lawyer@example.com');

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Wrong email or password.',
      );
    });

    it("shows the general error when the API can't be reached", async () => {
      stubApi(
        vi
          .fn<typeof fetch>()
          .mockRejectedValue(new TypeError('Failed to fetch')),
      );

      await signIn(renderPage(), 'lawyer@example.com');

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'We could not sign you in. Try again later.',
      );
    });
  });

  it('links to Create account and Forgot password', () => {
    renderPage();

    expect(
      screen.getByRole('link', { name: 'Create an account' }),
    ).toHaveAttribute('href', PATHS.createAccount);
    expect(
      screen.getByRole('link', { name: 'Forgot password?' }),
    ).toHaveAttribute('href', PATHS.forgotPassword);
  });

  it('disables the button while signing in', async () => {
    const fields = renderPage();

    await fields.user.type(fields.email, 'lawyer@example.com');
    await fields.user.type(fields.password, 'password1');
    await fields.user.click(fields.submit);

    expect(fields.submit).toBeDisabled();

    await vi.advanceTimersByTimeAsync(DELAY_MS);
  });
});
