import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import dayjs from 'dayjs';
import { act, StrictMode } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PATHS } from '@/routes/paths.ts';
import { CREATE_ACCOUNT_SETUP_ROUTE } from './createAccountSetupRoute.tsx';
import { CHECK_DELAY_MS } from './data/checkSubdomain.ts';
import { DELAY_MS } from './data/submitApplication.ts';
import { PROVIDER_IDS, SCREEN_IDS } from './ids.ts';
// The About you and Beneficial owners screens load on demand. Importing them here loads their code
// before any test runs, so the first test to reach one doesn't wait on that load.
import './screens/AboutScreen/AboutScreen.tsx';
import './screens/OwnersScreen/OwnersScreen.tsx';
import { getScreenOrder, SCREENS } from './steps.ts';

const LATER = 'Set up payments later';
const PROVIDER_HEADING = 'How would you like to get paid?';
const SUBDOMAIN_HEADING = 'Choose your portal address';

const renderWizard = (initialPath: string = PATHS.createAccountSetup) => {
  const router = createMemoryRouter([CREATE_ACCOUNT_SETUP_ROUTE], {
    initialEntries: [initialPath],
  });
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

  // StrictMode, as in main.tsx, so the tests see its double-run effects.
  render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>,
  );

  return { router, user };
};

const heading = (name: string) => screen.findByRole('heading', { name });

// The values shown next to a label in the owners list (its <dt>/<dd> pairs), one per owner.
const detailValues = (label: string) =>
  screen
    .getAllByText(label, { selector: 'dt' })
    .map((term) => term.nextElementSibling?.textContent);

const clickNext = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole('button', { name: 'Next' }));

// Next, or Submit application on Review: the button that moves on from any screen.
const clickForward = async (user: ReturnType<typeof userEvent.setup>) => {
  const button = screen.getByRole('button', {
    name: /^(Next|Submit application)$/,
  });
  const isSubmit = button.textContent === 'Submit application';

  await user.click(button);

  if (isSubmit) {
    await sendApplication();
  }
};

// Runs out the fake backend's delay, so a submit resolves without waiting in real time.
const sendApplication = () => act(() => vi.advanceTimersByTimeAsync(DELAY_MS));

const clickBack = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole('button', { name: 'Back' }));

const paste = async (
  user: ReturnType<typeof userEvent.setup>,
  label: string,
  value: string,
) => {
  await user.click(screen.getByLabelText(label));
  await user.paste(value);
};

const choose = async (
  user: ReturnType<typeof userEvent.setup>,
  label: string,
  option: string,
) => {
  await user.click(screen.getByRole('combobox', { name: label }));
  await user.click(await screen.findByRole('option', { name: option }));
};

// Fills every required field on the provider's Business details screen.
const fillBusiness = async (user: ReturnType<typeof userEvent.setup>) => {
  await choose(user, 'Business type', 'PLLC');
  await paste(user, 'Legal business name', 'Demo Law PLLC');
  await paste(user, 'EIN', '123456789');
  await paste(user, 'Address', '1 Main St');
  await paste(user, 'City', 'Austin');
  await choose(user, 'State', 'Texas');
  await paste(user, 'ZIP code', '78701');
  await paste(user, 'Phone', '5551234567');
};

// Types a date as MMDDYYYY into the Date of birth field's sections.
const typeDate = async (
  user: ReturnType<typeof userEvent.setup>,
  value: string,
) => {
  const group = screen.getByRole('group', { name: 'Date of birth' });

  await user.click(within(group).getAllByRole('spinbutton')[0]);
  await user.keyboard(value);
};

// Fills every required field on the provider's About you screen.
const fillAbout = async (
  user: ReturnType<typeof userEvent.setup>,
  ownership = '100',
) => {
  await heading('About you');
  await paste(user, 'Email', 'lawyer@example.com');
  await paste(user, 'First name', 'Ana');
  await paste(user, 'Last name', 'Ng');
  await paste(user, 'Job title', 'Owner');
  await paste(user, 'Bar Card number', '12345');
  await paste(user, 'Ownership (%)', ownership);
  await typeDate(user, '04281985');
  await paste(user, 'SSN', '123456789');
  await paste(user, 'Home address', '2 Oak St');
  await paste(user, 'City', 'Austin');
  await choose(user, 'State', 'Texas');
  await paste(user, 'ZIP code', '78702');
};

// From Business details, fills both screens and moves past About you.
const passBusinessDetails = async (
  user: ReturnType<typeof userEvent.setup>,
) => {
  await fillBusiness(user);
  await clickNext(user);
  await fillAbout(user);
  await clickNext(user);
};

const chooseProvider = async (
  user: ReturnType<typeof userEvent.setup>,
  label: string,
) => {
  await heading(PROVIDER_HEADING);
  await user.click(screen.getByRole('radio', { name: label }));
  await clickNext(user);
};

const fillSubdomain = async (
  user: ReturnType<typeof userEvent.setup>,
  name = 'biglaw',
) => {
  await heading(SUBDOMAIN_HEADING);
  await user.clear(screen.getByLabelText('Portal address'));

  if (name) {
    await paste(user, 'Portal address', name);
  }
};

// What a screen reader hears after the portal address field: its error, if any, then where clients go.
const portalDescription = (name: string, error?: string) =>
  [error, `Clients pay and sign in at: ${name}.paymylawyer.cc`]
    .filter(Boolean)
    .join(' ');

// Runs out the fake check's delay, so it resolves without waiting in real time.
const finishCheck = () =>
  act(() => vi.advanceTimersByTimeAsync(CHECK_DELAY_MS));

const passSubdomain = async (
  user: ReturnType<typeof userEvent.setup>,
  name?: string,
) => {
  await fillSubdomain(user, name);
  await clickNext(user);
  await finishCheck();
};

// Set up payments later's Subdomain screen: fills it, presses Create portal and runs out its one request.
const createPortal = async (
  user: ReturnType<typeof userEvent.setup>,
  name?: string,
) => {
  await fillSubdomain(user, name);
  await user.click(screen.getByRole('button', { name: 'Create portal' }));
  await sendApplication();
};

// From the provider choice, picks one and moves past Subdomain (creating the portal on Set up payments
// later).
const startPath = async (
  user: ReturnType<typeof userEvent.setup>,
  label: string,
) => {
  await chooseProvider(user, label);

  if (label === LATER) {
    await createPortal(user);
  } else {
    await passSubdomain(user);
  }
};

// Fills every field in the owner dialog.
const fillOwner = async (
  user: ReturnType<typeof userEvent.setup>,
  ownership: string,
  barNumber = '67890',
) => {
  await paste(user, 'First name', 'Ben');
  await paste(user, 'Last name', 'Ortiz');
  await paste(user, 'Job title', 'Partner');

  if (barNumber) {
    await paste(user, 'Bar Card number (optional)', barNumber);
  }

  await typeDate(user, '02031979');
  await paste(user, 'Ownership (%)', ownership);
  await paste(user, 'SSN', '987654321');
  await paste(user, 'Home address', '3 Elm St');
  await paste(user, 'City', 'Austin');
  await choose(user, 'State', 'Texas');
  await paste(user, 'ZIP code', '78703');
};

const closed = () =>
  waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

// Adds an owner through the dialog and waits for it to close.
const addOwner = async (
  user: ReturnType<typeof userEvent.setup>,
  ownership: string,
  barNumber?: string,
) => {
  await user.click(screen.getByRole('button', { name: 'Add owner' }));
  const dialog = await screen.findByRole('dialog', { name: 'Add owner' });

  await fillOwner(user, ownership, barNumber);
  await user.click(within(dialog).getByRole('button', { name: 'Save' }));
  await closed();
};

describe('CreateAccountSetup', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('opens on the provider choice without moving focus', async () => {
    renderWizard();

    expect(await heading(PROVIDER_HEADING)).not.toHaveFocus();
  });

  it('describes what each payment option involves', async () => {
    renderWizard();
    await heading(PROVIDER_HEADING);

    expect(
      screen.getByRole('radio', { name: 'Usio' }),
    ).toHaveAccessibleDescription(
      'Cards and ACH Short application. No ID documents needed.',
    );
    expect(
      screen.getByRole('radio', { name: 'Set up payments later' }),
    ).toHaveAccessibleDescription(
      'Create your portal now and add payments later.',
    );
  });

  it('requires a provider choice', async () => {
    const { user } = renderWizard();

    await heading(PROVIDER_HEADING);
    await clickNext(user);

    expect(screen.getByRole('radiogroup')).toHaveAccessibleDescription(
      'Choose how you want to get paid',
    );

    const usio = screen.getByRole('radio', { name: 'Usio' });
    const error = screen.getByText('Choose how you want to get paid');

    expect(usio).toHaveFocus();
    // Shown under the question, before the options.
    expect(
      error.compareDocumentPosition(usio) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('goes to Business details with focus on its heading', async () => {
    const { user } = renderWizard();

    await startPath(user, 'Usio');

    const title = await heading('Business details');

    await waitFor(() => expect(title).toHaveFocus());
  });

  it('keeps values after Next and Back', async () => {
    const { user } = renderWizard();

    await startPath(user, 'Usio');
    await heading('Business details');
    await fillBusiness(user);
    await clickNext(user);
    await heading('About you');
    await clickBack(user);
    await heading('Business details');

    expect(screen.getByLabelText('Legal business name')).toHaveValue(
      'Demo Law PLLC',
    );
  });

  it('keeps values after the browser Back button', async () => {
    const { router, user } = renderWizard();

    await startPath(user, 'Usio');
    await heading('Business details');
    await fillBusiness(user);
    await clickNext(user);
    await heading('About you');
    await act(() => router.navigate(-1));

    await heading('Business details');
    expect(screen.getByLabelText('Legal business name')).toHaveValue(
      'Demo Law PLLC',
    );
  });

  it('walks every Usio screen in order', async () => {
    const { user } = renderWizard();

    await startPath(user, 'Usio');
    await heading('Business details');
    await fillBusiness(user);
    await clickNext(user);
    await fillAbout(user);

    for (const name of ['Beneficial owners', 'Review & submit', 'Portal']) {
      await clickForward(user);
      expect(await heading(name)).toBeInTheDocument();
    }

    expect(
      screen.queryByRole('button', { name: 'Next' }),
    ).not.toBeInTheDocument();
  });

  describe('set up payments later', () => {
    it('creates the portal and locks the subdomain', async () => {
      const { router, user } = renderWizard();

      await chooseProvider(user, LATER);
      await heading(SUBDOMAIN_HEADING);

      expect(
        screen.queryByRole('button', { name: 'Next' }),
      ).not.toBeInTheDocument();

      await createPortal(user);

      expect(await heading('Portal')).toHaveFocus();
      expect(
        screen.queryByRole('button', { name: 'Back' }),
      ).not.toBeInTheDocument();

      for (const path of [PATHS.setupPortalAddress, PATHS.setupProvider]) {
        await act(() => router.navigate(path));

        expect(await heading('Portal')).toBeInTheDocument();
      }
    });

    it('creates the portal with one request', async () => {
      const { user } = renderWizard();

      await chooseProvider(user, LATER);
      await fillSubdomain(user);
      await user.click(screen.getByRole('button', { name: 'Create portal' }));
      await act(() => vi.advanceTimersByTimeAsync(DELAY_MS));

      // Well under a second wait, so a check before the request would still be running.
      await waitFor(
        () =>
          expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
            'Portal',
          ),
        { timeout: 100 },
      );
    });

    it('ignores the portal being created after leaving the screen', async () => {
      const { router, user } = renderWizard();

      await chooseProvider(user, LATER);
      await fillSubdomain(user);
      await user.click(screen.getByRole('button', { name: 'Create portal' }));
      await act(() => router.navigate(-1));
      await heading(PROVIDER_HEADING);
      await sendApplication();

      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
        PROVIDER_HEADING,
      );
    });

    it('ignores a second Enter while creating the portal', async () => {
      const { user } = renderWizard();

      await chooseProvider(user, LATER);
      await fillSubdomain(user);
      await user.keyboard('{Enter}');
      await user.keyboard('{Enter}');

      expect(
        screen.getByRole('button', { name: /Create portal/ }),
      ).toBeDisabled();

      await sendApplication();

      expect(await heading('Portal')).toHaveFocus();
    });

    it.each(['late', 'www'])(
      'shows "%s" as taken on the field',
      async (name) => {
        const { user } = renderWizard();

        await chooseProvider(user, LATER);
        await createPortal(user, name);

        const field = screen.getByLabelText('Portal address');

        await waitFor(() =>
          expect(field).toHaveAccessibleDescription(
            portalDescription(
              name,
              'That portal address is already taken. Enter a different one.',
            ),
          ),
        );
        expect(field).toHaveFocus();
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      },
    );

    it('clears a taken name as soon as it changes', async () => {
      const { user } = renderWizard();

      await chooseProvider(user, LATER);
      await fillSubdomain(user, 'late');
      await user.keyboard('{Enter}');
      await sendApplication();

      const field = screen.getByLabelText('Portal address');

      await waitFor(() =>
        expect(field).toHaveAccessibleDescription(
          portalDescription(
            'late',
            'That portal address is already taken. Enter a different one.',
          ),
        ),
      );

      await user.type(field, 'r');

      expect(field).toHaveAccessibleDescription(portalDescription('later'));
    });

    it('shows an alert when the portal could not be created', async () => {
      const { user } = renderWizard();

      await chooseProvider(user, LATER);
      await createPortal(user, 'fail');

      const alert = await screen.findByRole('alert');

      expect(alert).toHaveTextContent(
        'We could not create your portal. Try again later.',
      );
      expect(alert).toHaveFocus();
      expect(screen.getByLabelText('Portal address')).toHaveValue('fail');
      expect(screen.getByRole('button', { name: 'Back' })).toBeInTheDocument();
    });
  });

  describe('subdomain', () => {
    it.each(['Usio', 'Set up payments later'])(
      '%s asks for it first',
      async (label) => {
        const { user } = renderWizard();

        await chooseProvider(user, label);

        expect(await heading(SUBDOMAIN_HEADING)).toHaveFocus();
        expect(screen.getByLabelText('Portal address')).toHaveValue('');
        expect(screen.getByText('yourfirm.paymylawyer.cc')).toBeInTheDocument();
        expect(screen.getByRole('note')).toHaveTextContent(
          "The portal address can't be changed once it's created.",
        );
      },
    );

    it('ends the field with the domain and tells screen readers the full address', async () => {
      const { user } = renderWizard();

      await chooseProvider(user, 'Usio');
      await heading(SUBDOMAIN_HEADING);

      const field = screen.getByLabelText('Portal address');

      expect(field.parentElement).toHaveTextContent('.paymylawyer.cc');
      expect(field).toHaveAccessibleDescription(portalDescription('yourfirm'));
    });

    it.each([
      ['', 'Portal address is required'],
      ['ab', 'Enter at least 3 characters'],
      ['a'.repeat(64), 'Enter 63 characters or fewer'],
      ['big_law', 'Enter only lowercase letters, numbers and hyphens'],
      [
        'biglaw.paymylawyer.cc',
        'Enter only lowercase letters, numbers and hyphens',
      ],
      [
        '-biglaw',
        'Enter a portal address that starts and ends with a letter or number',
      ],
      [
        'biglaw-',
        'Enter a portal address that starts and ends with a letter or number',
      ],
    ])('rejects "%s"', async (name, message) => {
      const { user } = renderWizard();

      await chooseProvider(user, 'Usio');
      await passSubdomain(user, name);

      const field = screen.getByLabelText('Portal address');

      await waitFor(() =>
        expect(field).toHaveAccessibleDescription(
          portalDescription(name || 'yourfirm', message),
        ),
      );
      expect(field).toHaveFocus();
    });

    it.each(['law', 'big-law-2', 'a'.repeat(63)])(
      'accepts "%s"',
      async (name) => {
        const { user } = renderWizard();

        await chooseProvider(user, 'Usio');
        await passSubdomain(user, name);

        expect(await heading('Business details')).toBeInTheDocument();
      },
    );

    it('lowercases the name, previews it and ignores spaces around it', async () => {
      const { user } = renderWizard();

      await chooseProvider(user, 'Usio');
      await fillSubdomain(user, ' BigLaw ');

      expect(screen.getByText('biglaw.paymylawyer.cc')).toBeInTheDocument();

      await clickNext(user);
      await finishCheck();

      expect(await heading('Business details')).toBeInTheDocument();
    });

    it.each(['taken', 'www'])('says "%s" is taken', async (name) => {
      const { user } = renderWizard();

      await chooseProvider(user, 'Usio');
      await passSubdomain(user, name);

      const field = screen.getByLabelText('Portal address');

      expect(field).toHaveAccessibleDescription(
        portalDescription(
          name,
          'That portal address is already taken. Enter a different one.',
        ),
      );
      expect(field).toHaveFocus();

      await user.type(field, 'x');

      await waitFor(() =>
        expect(field).toHaveAccessibleDescription(
          portalDescription(`${name}x`),
        ),
      );

      await clickNext(user);
      await finishCheck();

      expect(await heading('Business details')).toBeInTheDocument();
    });

    it('clears a taken name as soon as it changes', async () => {
      const { user } = renderWizard();

      await chooseProvider(user, 'Usio');
      await fillSubdomain(user, 'taken');
      await user.keyboard('{Enter}');
      await finishCheck();

      const field = screen.getByLabelText('Portal address');

      await waitFor(() =>
        expect(field).toHaveAccessibleDescription(
          portalDescription(
            'taken',
            'That portal address is already taken. Enter a different one.',
          ),
        ),
      );

      await user.type(field, 'r');

      expect(field).toHaveAccessibleDescription(portalDescription('takenr'));
    });

    it('shows an alert when the check fails, and Next checks again', async () => {
      const { user } = renderWizard();

      await chooseProvider(user, 'Usio');
      await passSubdomain(user, 'error');

      const alert = await screen.findByRole('alert');

      expect(alert).toHaveTextContent(
        'We could not confirm your portal address is available. Try again later.',
      );
      expect(alert).toHaveFocus();
      expect(screen.getByLabelText('Portal address')).toHaveValue('error');

      await clickNext(user);

      expect(screen.queryByRole('alert')).not.toBeInTheDocument();

      await finishCheck();

      expect(await screen.findByRole('alert')).toHaveFocus();
    });

    it('closes Next and Back while checking', async () => {
      const { user } = renderWizard();

      await chooseProvider(user, 'Usio');
      await fillSubdomain(user);
      await clickNext(user);

      expect(screen.getByRole('button', { name: /Next/ })).toBeDisabled();
      expect(
        screen.queryByRole('button', { name: 'Back' }),
      ).not.toBeInTheDocument();
    });

    it('keeps the name from changing while checking', async () => {
      const { user } = renderWizard();

      await chooseProvider(user, 'Usio');
      await fillSubdomain(user);
      const field = screen.getByLabelText('Portal address');
      await clickNext(user);
      await user.type(field, 'x');

      expect(field).toHaveValue('biglaw');
      expect(field).toHaveAttribute('readonly');

      await finishCheck();
      await heading('Business details');
    });

    it('ignores the check after leaving the screen', async () => {
      const { router, user } = renderWizard();

      await chooseProvider(user, 'Usio');
      await fillSubdomain(user);
      await clickNext(user);
      await act(() => router.navigate(-1));
      await heading(PROVIDER_HEADING);

      expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();

      await finishCheck();

      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
        PROVIDER_HEADING,
      );
    });
  });

  describe('Usio business details', () => {
    const provider = 'Usio';
    const toBusiness = async () => {
      const wizard = renderWizard();

      await startPath(wizard.user, provider);
      await heading('Business details');

      return wizard;
    };

    it('shows no errors before anything is touched', async () => {
      await toBusiness();

      expect(
        screen.queryAllByText(/is required$|^Enter |^Choose |^You must/),
      ).toHaveLength(0);
    });

    it("checks a field when it's left", async () => {
      const { user } = await toBusiness();

      await user.click(screen.getByLabelText('EIN'));
      await user.tab();

      expect(screen.getByLabelText('EIN')).toHaveAccessibleDescription(
        'EIN is required',
      );
    });

    it('clears an error from Next as soon as the field is fixed', async () => {
      const { user } = await toBusiness();

      await clickNext(user);

      expect(
        screen.getByText('Legal business name is required'),
      ).toBeInTheDocument();
      expect(screen.getByText('EIN is required')).toBeInTheDocument();

      await paste(user, 'Legal business name', 'Big Law');

      expect(
        screen.queryByText('Legal business name is required'),
      ).not.toBeInTheDocument();

      await paste(user, 'EIN', '123456789');

      expect(screen.queryByText('EIN is required')).not.toBeInTheDocument();
    });

    it('says a malformed EIN needs 9 digits', async () => {
      const { user } = await toBusiness();

      await paste(user, 'EIN', '12345');
      await user.tab();

      expect(screen.getByLabelText('EIN')).toHaveAccessibleDescription(
        'Enter a 9-digit EIN',
      );
    });

    it.each([
      ['Legal business name', 'Enter at least 5 characters', 'Firm'],
      ['Legal business name', 'Enter 50 characters or fewer', 'L'.repeat(51)],
      ['Doing business as (optional)', 'Enter at least 2 characters', 'D'],
      ['City', 'Enter 38 characters or fewer', 'C'.repeat(39)],
    ])('limits %s: %s', async (label, message, value) => {
      const { user } = await toBusiness();

      await paste(user, label, value);
      await user.tab();

      expect(screen.getByLabelText(label)).toHaveAccessibleDescription(message);
    });

    it('rejects optional fields that are only spaces', async () => {
      const { user } = await toBusiness();
      const labels = [
        'Doing business as (optional)',
        'Website (optional)',
        'Address 2 (optional)',
      ];

      await fillBusiness(user);

      for (const label of labels) {
        await paste(user, label, '   ');
      }

      await clickNext(user);

      for (const label of labels) {
        expect(screen.getByLabelText(label)).toHaveAccessibleDescription(
          'Enter text or leave this field empty',
        );
      }

      expect(
        screen.getByRole('heading', { name: 'Business details' }),
      ).toBeInTheDocument();
    });

    it('formats the phone and EIN as you type', async () => {
      const { user } = await toBusiness();

      await paste(user, 'Phone', '5551234567');
      await paste(user, 'EIN', '123456789');

      expect(screen.getByLabelText('Phone')).toHaveValue('(555) 123-4567');
      expect(screen.getByLabelText('EIN')).toHaveValue('12-3456789');
    });

    it('keeps the website as typed', async () => {
      const { user } = await toBusiness();

      await paste(user, 'Website (optional)', 'yourfirm.com');
      await user.tab();

      expect(screen.getByLabelText('Website (optional)')).toHaveValue(
        'yourfirm.com',
      );
      expect(
        screen.queryByText('Enter a web address, like https://yourfirm.com'),
      ).not.toBeInTheDocument();
    });

    it('rejects a website that is not http or https', async () => {
      const { user } = await toBusiness();

      await paste(user, 'Website (optional)', 'ftp://files.example.com');
      await user.tab();

      expect(
        screen.getByText('Enter a web address, like https://yourfirm.com'),
      ).toBeInTheDocument();
    });

    it('accepts a ZIP code with spaces around it', async () => {
      const { user } = await toBusiness();

      await paste(user, 'ZIP code', ' 78701 ');
      await user.tab();

      expect(
        screen.queryByText('Enter a 5-digit ZIP code'),
      ).not.toBeInTheDocument();
    });

    it('rejects an invalid website', async () => {
      const { user } = await toBusiness();

      await paste(user, 'Website (optional)', 'not a site');
      await user.tab();

      expect(
        screen.getByLabelText('Website (optional)'),
      ).toHaveAccessibleDescription(
        'Enter a web address, like https://yourfirm.com',
      );
    });

    it('requires a state and starts empty', async () => {
      const { user } = await toBusiness();

      expect(
        screen.getByRole('combobox', { name: 'State' }),
      ).not.toHaveTextContent(/\w/);

      await clickNext(user);

      expect(screen.getByText('State is required')).toBeInTheDocument();
    });

    it('focuses the first invalid field on Next', async () => {
      const { user } = await toBusiness();

      await clickNext(user);

      expect(
        screen.getByRole('combobox', { name: 'Business type' }),
      ).toHaveFocus();
      expect(screen.getByText('Business type is required')).toBeInTheDocument();
    });

    it('labels optional fields and marks nothing with an asterisk', async () => {
      await toBusiness();

      expect(
        screen.getByLabelText('Doing business as (optional)'),
      ).toBeInTheDocument();
      expect(screen.getByLabelText('Address 2 (optional)')).toBeInTheDocument();
      expect(screen.getByLabelText('Website (optional)')).toBeInTheDocument();
      expect(screen.queryByText('*')).not.toBeInTheDocument();
    });

    it('keeps every answer after Next and Back', async () => {
      const { user } = await toBusiness();

      await fillBusiness(user);
      await clickNext(user);
      await heading('About you');
      await clickBack(user);
      await heading('Business details');

      expect(
        screen.getByRole('combobox', { name: 'Business type' }),
      ).toHaveTextContent('PLLC');
      expect(screen.getByRole('combobox', { name: 'State' })).toHaveTextContent(
        'Texas',
      );
      expect(screen.getByLabelText('EIN')).toHaveValue('12-3456789');
      expect(screen.getByLabelText('ZIP code')).toHaveValue('78701');
    });
  });

  describe('Usio about you', () => {
    const provider = 'Usio';
    const nextHeading = 'Beneficial owners';
    const toAbout = async () => {
      const wizard = renderWizard();

      await startPath(wizard.user, provider);
      await heading('Business details');
      await fillBusiness(wizard.user);
      await clickNext(wizard.user);
      await heading('About you');

      return wizard;
    };

    const dateText = (date: dayjs.Dayjs) => date.format('MMDDYYYY');

    it('requires a Bar Card number', async () => {
      const { user } = await toAbout();

      await user.click(screen.getByLabelText('Bar Card number'));
      await user.tab();

      expect(
        screen.getByLabelText('Bar Card number'),
      ).toHaveAccessibleDescription('Bar Card number is required');
    });

    it.each([
      ['First name', 'Enter at least 2 characters', 'A'],
      ['Last name', 'Enter 50 characters or fewer', 'N'.repeat(51)],
      ['Job title', 'Enter 50 characters or fewer', 'T'.repeat(51)],
      ['Bar Card number', 'Enter 40 characters or fewer', '1'.repeat(41)],
    ])('limits %s: %s', async (label, message, value) => {
      const { user } = await toAbout();

      await paste(user, label, value);
      await user.tab();

      expect(screen.getByLabelText(label)).toHaveAccessibleDescription(message);
    });

    it('treats a Bar Card number of only spaces as missing', async () => {
      const { user } = await toAbout();

      await paste(user, 'Bar Card number', '   ');
      await user.tab();

      expect(
        screen.getByLabelText('Bar Card number'),
      ).toHaveAccessibleDescription('Bar Card number is required');
    });

    it('says a first name of only spaces is required', async () => {
      const { user } = await toAbout();

      await paste(user, 'First name', '   ');
      await user.tab();

      expect(screen.getByLabelText('First name')).toHaveAccessibleDescription(
        'First name is required',
      );
    });

    it('explains why it asks', async () => {
      await toAbout();

      expect(
        screen.getByText('We use this to verify your identity.'),
      ).toBeInTheDocument();
    });

    it('starts with an empty date of birth', async () => {
      await toAbout();

      expect(
        screen.getByRole('group', { name: 'Date of birth' }),
      ).toHaveTextContent('MM/DD/YYYY');
    });

    it('shows no date error while the calendar is open', async () => {
      const { user } = await toAbout();

      await user.click(screen.getByRole('button', { name: /choose date/i }));
      await screen.findByRole('dialog');

      expect(
        screen.queryByText('Enter full date of birth'),
      ).not.toBeInTheDocument();
    });

    it('rejects someone under 18', async () => {
      const { user } = await toAbout();

      await typeDate(user, dateText(dayjs().subtract(17, 'year')));
      await user.tab();

      expect(
        await screen.findByText('Must be 18 or older'),
      ).toBeInTheDocument();
    });

    it('accepts someone who turns 18 today', async () => {
      const { user } = await toAbout();

      await typeDate(user, dateText(dayjs().subtract(18, 'year')));
      await user.tab();
      await clickNext(user);

      expect(screen.queryByText('Must be 18 or older')).not.toBeInTheDocument();

      await typeDate(
        user,
        dateText(dayjs().subtract(18, 'year').add(1, 'day')),
      );
      await user.tab();

      expect(
        await screen.findByText('Must be 18 or older'),
      ).toBeInTheDocument();
    });

    it('asks for the full date when only part is typed', async () => {
      const { user } = await toAbout();

      await typeDate(user, '0428');
      await user.tab();

      expect(
        await screen.findByText('Enter full date of birth'),
      ).toBeInTheDocument();
    });

    it('rejects an impossible date', async () => {
      const { user } = await toAbout();

      await typeDate(user, '02311985');
      await user.tab();

      expect(
        await screen.findByText('Enter a real date of birth'),
      ).toBeInTheDocument();
    });

    // A text input masked with CSS, not type='password', so password managers don't treat
    // About you as a login form and fill a saved password into it.
    it('masks the SSN without making it a password field', async () => {
      const { user } = await toAbout();
      const ssn = screen.getByLabelText('SSN');

      expect(ssn).toHaveAttribute('type', 'text');
      expect(ssn).toHaveAttribute('data-masked', 'true');

      await user.click(screen.getByRole('button', { name: 'Show SSN' }));

      expect(ssn).toHaveAttribute('data-masked', 'false');

      await user.click(screen.getByRole('button', { name: 'Hide SSN' }));

      expect(ssn).toHaveAttribute('data-masked', 'true');
    });

    it.each([
      ['123-45-6789', false],
      ['123 45 6789', false],
      ['12345678a', true],
      ['12345678', true],
    ])('checks the SSN %s', async (value, isInvalid) => {
      const { user } = await toAbout();

      await paste(user, 'SSN', value);
      await user.tab();

      expect(screen.queryByText('Enter a 9-digit SSN') !== null).toBe(
        isInvalid,
      );
    });

    it.each([
      ['0', true],
      ['101', true],
      ['1', false],
      ['100', false],
    ])('checks the ownership %s', async (value, isInvalid) => {
      const { user } = await toAbout();

      await paste(user, 'Ownership (%)', value);
      await user.tab();

      expect(
        screen.queryByText('Enter a percentage from 1 to 100') !== null,
      ).toBe(isInvalid);
    });

    it('keeps only digits in Ownership', async () => {
      const { user } = await toAbout();
      const ownership = screen.getByLabelText('Ownership (%)');

      await paste(user, 'Ownership (%)', '50.5%');

      expect(ownership).toHaveValue('505');

      await user.clear(ownership);
      await paste(user, 'Ownership (%)', 'abc40');

      expect(ownership).toHaveValue('40');
    });

    it('does not mention additional owners', async () => {
      await toAbout();

      expect(screen.queryByText(/additional owners/i)).not.toBeInTheDocument();
    });

    it('goes on after a complete screen', async () => {
      const { user } = await toAbout();

      await fillAbout(user);
      await clickNext(user);

      expect(await heading(nextHeading)).toBeInTheDocument();
    });

    it('keeps your answers after trying Set up payments later', async () => {
      const { user } = await toAbout();

      await clickBack(user);
      await heading('Business details');
      await clickBack(user);
      await heading(SUBDOMAIN_HEADING);
      await clickBack(user);
      await chooseProvider(user, LATER);
      await heading(SUBDOMAIN_HEADING);
      await clickBack(user);
      await startPath(user, provider);
      await heading('Business details');

      expect(screen.getByLabelText('Legal business name')).toHaveValue(
        'Demo Law PLLC',
      );
    });
  });

  describe('Usio beneficial owners', () => {
    const provider = 'Usio';
    const nextHeading = 'Review & submit';
    // Walks to the owners screen with the applicant owning 60%.
    const toOwners = async () => {
      const wizard = renderWizard();

      await startPath(wizard.user, provider);
      await heading('Business details');
      await fillBusiness(wizard.user);
      await clickNext(wizard.user);
      await fillAbout(wizard.user, '60');
      await clickNext(wizard.user);
      await heading('Beneficial owners');

      return wizard;
    };

    it('shows you from About you', async () => {
      await toOwners();

      expect(screen.getByText('Ana Ng')).toBeInTheDocument();
      expect(screen.queryByText(/\(you\)/)).not.toBeInTheDocument();
      expect(detailValues('Bar Card #')).toContain('12345');
      expect(detailValues('Title')).toContain('Owner');
      expect(detailValues('Ownership')).toEqual(['60%']);
      expect(detailValues('Total')).toEqual(['60%']);
      expect(
        screen.getByRole('button', { name: 'Edit your details' }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: /^Remove/ }),
      ).not.toBeInTheDocument();
    });

    it('starts Add owner with an empty, optional bar number', async () => {
      const { user } = await toOwners();

      await user.click(screen.getByRole('button', { name: 'Add owner' }));
      const dialog = await screen.findByRole('dialog', { name: 'Add owner' });

      expect(
        within(dialog).getByLabelText('Bar Card number (optional)'),
      ).toHaveValue('');
    });

    it("leaves an owner's bar number blank", async () => {
      const { user } = await toOwners();

      await addOwner(user, '40', '');

      expect(detailValues('Bar Card #')).toContain('—');
      expect(detailValues('Bar Card #')).toContain('12345');
    });

    it('adds an owner', async () => {
      const { user } = await toOwners();

      await addOwner(user, '40');

      expect(screen.getByText('Ben Ortiz')).toBeInTheDocument();
      expect(screen.getByText('40%')).toBeInTheDocument();
      expect(detailValues('Bar Card #')).toContain('67890');
      expect(detailValues('Title')).toContain('Partner');
      expect(detailValues('Total')).toEqual(['100%']);
      expect(
        screen.queryByRole('button', { name: 'Add owner' }),
      ).not.toBeInTheDocument();
      expect(screen.queryByText(/987/)).not.toBeInTheDocument();
    });

    it("rejects an owner's Bar Card number of only spaces", async () => {
      const { user } = await toOwners();

      await user.click(screen.getByRole('button', { name: 'Add owner' }));
      const dialog = await screen.findByRole('dialog', { name: 'Add owner' });

      await fillOwner(user, '40', '   ');
      await user.click(within(dialog).getByRole('button', { name: 'Save' }));

      expect(
        within(dialog).getByLabelText('Bar Card number (optional)'),
      ).toHaveAccessibleDescription('Enter text or leave this field empty');
    });

    it('saves an owner with Enter without leaving the screen', async () => {
      const { user } = await toOwners();

      await user.click(screen.getByRole('button', { name: 'Add owner' }));
      await screen.findByRole('dialog', { name: 'Add owner' });
      await fillOwner(user, '40');
      await user.click(screen.getByLabelText('ZIP code'));
      await user.keyboard('{Enter}');
      await closed();

      expect(screen.getByText('Ben Ortiz')).toBeInTheDocument();
      expect(
        screen.getByRole('heading', { level: 1, name: 'Beneficial owners' }),
      ).toBeInTheDocument();
    });

    it('edits an owner', async () => {
      const { user } = await toOwners();

      await addOwner(user, '30');
      await user.click(screen.getByRole('button', { name: 'Edit Ben Ortiz' }));
      const dialog = await screen.findByRole('dialog', {
        name: 'Edit owner',
      });

      expect(within(dialog).getByLabelText('First name')).toHaveValue('Ben');
      expect(within(dialog).getByLabelText('Ownership (%)')).toHaveValue('30');

      await user.clear(within(dialog).getByLabelText('Ownership (%)'));
      await paste(user, 'Ownership (%)', '40');
      await user.click(within(dialog).getByRole('button', { name: 'Save' }));
      await closed();

      expect(screen.getByText('40%')).toBeInTheDocument();
      expect(detailValues('Total')).toEqual(['100%']);
    });

    it('saves an owner unchanged at a full total', async () => {
      const { user } = await toOwners();

      await addOwner(user, '40');
      await user.click(screen.getByRole('button', { name: 'Edit Ben Ortiz' }));
      const dialog = await screen.findByRole('dialog', {
        name: 'Edit owner',
      });

      await user.click(within(dialog).getByRole('button', { name: 'Save' }));
      await closed();

      expect(detailValues('Total')).toEqual(['100%']);
    });

    it('requires a job title for an owner', async () => {
      const { user } = await toOwners();

      await user.click(screen.getByRole('button', { name: 'Add owner' }));
      const dialog = await screen.findByRole('dialog', { name: 'Add owner' });

      await user.click(within(dialog).getByRole('button', { name: 'Save' }));

      expect(
        await within(dialog).findByText('Job title is required'),
      ).toBeInTheDocument();
    });

    it('limits an owner to what is left', async () => {
      const { user } = await toOwners();

      await user.click(screen.getByRole('button', { name: 'Add owner' }));
      await screen.findByRole('dialog', { name: 'Add owner' });
      await paste(user, 'Ownership (%)', '41');
      await user.tab();

      expect(
        await screen.findByText("Total ownership can't be over 100%"),
      ).toBeInTheDocument();
    });

    it("won't save an owner while the total is over 100%", async () => {
      const { user } = await toOwners();

      await addOwner(user, '40');
      await clickBack(user);
      await heading('About you');
      await user.clear(screen.getByLabelText('Ownership (%)'));
      await paste(user, 'Ownership (%)', '70');
      await clickNext(user);
      await heading('Beneficial owners');
      await user.click(screen.getByRole('button', { name: 'Edit Ben Ortiz' }));
      const dialog = await screen.findByRole('dialog', { name: 'Edit owner' });

      await user.click(within(dialog).getByRole('button', { name: 'Save' }));

      expect(
        await within(dialog).findByText("Total ownership can't be over 100%"),
      ).toBeInTheDocument();
      expect(screen.queryByText(/-\d+%|Enter 0%/)).not.toBeInTheDocument();
    });

    it('removes only the chosen owner', async () => {
      const { user } = await toOwners();

      await addOwner(user, '10');
      await addOwner(user, '20');
      await user.click(
        screen.getAllByRole('button', { name: 'Remove Ben Ortiz' })[0],
      );
      const confirm = await screen.findByRole('alertdialog', {
        name: 'Remove Ben Ortiz?',
      });

      await user.click(within(confirm).getByRole('button', { name: 'Remove' }));
      await waitFor(() =>
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
      );

      expect(screen.getAllByText('Ben Ortiz')).toHaveLength(1);
      expect(screen.getByText('20%')).toBeInTheDocument();
      expect(screen.queryByText('10%')).not.toBeInTheDocument();
    });

    it('keeps the name in the Remove dialog while it closes', async () => {
      const { user } = await toOwners();

      await addOwner(user, '40');
      await user.click(
        screen.getByRole('button', { name: 'Remove Ben Ortiz' }),
      );
      const confirm = await screen.findByRole('alertdialog', {
        name: 'Remove Ben Ortiz?',
      });

      await user.click(within(confirm).getByRole('button', { name: 'Remove' }));

      expect(screen.queryByText('Remove ?')).not.toBeInTheDocument();
      expect(screen.getByText('Remove Ben Ortiz?')).toBeInTheDocument();
    });

    it('puts focus on Keep when the remove dialog opens', async () => {
      const { user } = await toOwners();

      await addOwner(user, '40');
      await user.click(
        screen.getByRole('button', { name: 'Remove Ben Ortiz' }),
      );
      const confirm = await screen.findByRole('alertdialog', {
        name: 'Remove Ben Ortiz?',
      });

      await waitFor(() =>
        expect(
          within(confirm).getByRole('button', { name: 'Keep' }),
        ).toHaveFocus(),
      );
    });

    it('keeps the owner when removal is cancelled', async () => {
      const { user } = await toOwners();

      await addOwner(user, '40');
      await user.click(
        screen.getByRole('button', { name: 'Remove Ben Ortiz' }),
      );
      const confirm = await screen.findByRole('alertdialog', {
        name: 'Remove Ben Ortiz?',
      });

      await user.click(within(confirm).getByRole('button', { name: 'Keep' }));
      await waitFor(() =>
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
      );

      expect(screen.getByText('Ben Ortiz')).toBeInTheDocument();
    });

    it('blocks a total over 100% on Next', async () => {
      const { user } = await toOwners();

      await addOwner(user, '40');
      await clickBack(user);
      await heading('About you');
      await user.clear(screen.getByLabelText('Ownership (%)'));
      await paste(user, 'Ownership (%)', '70');
      await clickNext(user);
      await heading('Beneficial owners');
      await clickNext(user);

      const alert = await screen.findByRole('alert');

      expect(alert).toHaveTextContent(
        "Total ownership is 110%. It can't be over 100%.",
      );
      expect(alert).toHaveFocus();
      expect(
        screen.getByRole('heading', { level: 1, name: 'Beneficial owners' }),
      ).toBeInTheDocument();
    });

    it('clears the total error once it is fixed in About you', async () => {
      const { user } = await toOwners();

      await addOwner(user, '40');
      await clickBack(user);
      await heading('About you');
      await user.clear(screen.getByLabelText('Ownership (%)'));
      await paste(user, 'Ownership (%)', '70');
      await clickNext(user);
      await heading('Beneficial owners');
      await clickNext(user);
      await screen.findByRole('alert');
      await user.click(
        screen.getByRole('button', { name: 'Edit your details' }),
      );
      await heading('About you');
      await user.clear(screen.getByLabelText('Ownership (%)'));
      await paste(user, 'Ownership (%)', '60');
      await clickNext(user);
      await heading('Beneficial owners');

      await waitFor(() =>
        expect(screen.queryByRole('alert')).not.toBeInTheDocument(),
      );
      // The out-of-date error never shows, so it can't take focus from the heading.
      expect(
        screen.getByRole('heading', { level: 1, name: 'Beneficial owners' }),
      ).toHaveFocus();
    });

    it('moves focus to Add owner after removing an owner', async () => {
      const { user } = await toOwners();

      await addOwner(user, '40');
      await user.click(
        screen.getByRole('button', { name: 'Remove Ben Ortiz' }),
      );
      const confirm = await screen.findByRole('alertdialog', {
        name: 'Remove Ben Ortiz?',
      });

      await user.click(within(confirm).getByRole('button', { name: 'Remove' }));

      await waitFor(() =>
        expect(screen.getByRole('button', { name: 'Add owner' })).toHaveFocus(),
      );
    });

    it('moves focus to the list when a save hides Add owner', async () => {
      const { user } = await toOwners();

      await addOwner(user, '40');

      await waitFor(() =>
        expect(
          screen.getByRole('list', { name: 'Beneficial owners' }),
        ).toHaveFocus(),
      );
    });

    it('goes on with a total under 100%', async () => {
      const { user } = await toOwners();

      await clickNext(user);

      expect(await heading(nextHeading)).toBeInTheDocument();
    });

    it('edit your details goes to About you', async () => {
      const { user } = await toOwners();

      await user.click(
        screen.getByRole('button', { name: 'Edit your details' }),
      );

      expect(await heading('About you')).toBeInTheDocument();
    });
  });

  describe('Usio review', () => {
    const provider = 'Usio';
    const providerId = PROVIDER_IDS.usio;
    // The screen Submit application opens (Portal).
    const order = getScreenOrder(providerId);
    const afterReview =
      SCREENS[order[order.indexOf(SCREEN_IDS.review) + 1]].title;

    // Walks to Review & submit, adding owners on the way.
    const toReview = async (
      owners: { barNumber?: string; ownership: string }[] = [],
    ) => {
      const wizard = renderWizard();
      const total = owners.reduce(
        (sum, owner) => sum + Number(owner.ownership),
        0,
      );

      await startPath(wizard.user, provider);
      await heading('Business details');
      await fillBusiness(wizard.user);
      await clickNext(wizard.user);
      await fillAbout(wizard.user, String(100 - total));
      await clickNext(wizard.user);
      await heading('Beneficial owners');

      for (const owner of owners) {
        await addOwner(wizard.user, owner.ownership, owner.barNumber);
      }

      await clickNext(wizard.user);

      await heading('Review & submit');

      return wizard;
    };

    const section = (name: string) => screen.getByRole('region', { name });

    // The <dd> next to a label in a section.
    const valueOf = (container: HTMLElement, label: string) => {
      const value = within(container).getByText(label, {
        selector: 'dt',
      }).nextElementSibling;

      if (!(value instanceof HTMLElement)) {
        throw new Error(`No value for ${label}`);
      }

      return value;
    };

    it.each([
      [
        'Edit business details',
        'Business details',
        'Legal business name',
        'Demo Law PLLC',
      ],
      ['Edit about you', 'About you', 'Email', 'lawyer@example.com'],
    ])(
      '%s opens its screen with your answers',
      async (link, title, label, value) => {
        const { user } = await toReview();

        await user.click(screen.getByRole('link', { name: link }));

        expect(await heading(title)).toHaveFocus();
        expect(screen.getByLabelText(label)).toHaveValue(value);
      },
    );

    it('shows the subdomain with an Edit link', async () => {
      const { user } = await toReview();

      expect(section('Portal address')).toHaveTextContent(
        'biglaw.paymylawyer.cc',
      );

      await user.click(
        screen.getByRole('link', { name: 'Edit portal address' }),
      );

      expect(await heading(SUBDOMAIN_HEADING)).toHaveFocus();
      expect(screen.getByLabelText('Portal address')).toHaveValue('biglaw');
    });

    it('checks a subdomain changed from Review', async () => {
      const { user } = await toReview();

      await user.click(
        screen.getByRole('link', { name: 'Edit portal address' }),
      );
      await fillSubdomain(user, 'taken');
      await user.click(screen.getByRole('button', { name: 'Back to review' }));
      await finishCheck();

      expect(
        screen.getByLabelText('Portal address'),
      ).toHaveAccessibleDescription(
        portalDescription(
          'taken',
          'That portal address is already taken. Enter a different one.',
        ),
      );

      await fillSubdomain(user, 'smalllaw');
      await user.click(screen.getByRole('button', { name: 'Back to review' }));
      await finishCheck();
      await heading('Review & submit');

      expect(section('Portal address')).toHaveTextContent(
        'smalllaw.paymylawyer.cc',
      );
    });

    it('Edit beneficial owners opens the owners screen', async () => {
      const { user } = await toReview([{ ownership: '40' }]);

      await user.click(
        screen.getByRole('link', { name: 'Edit beneficial owners' }),
      );

      expect(await heading('Beneficial owners')).toHaveFocus();
      expect(screen.getByText('Ben Ortiz')).toBeInTheDocument();
    });

    it('offers Back to review after Edit', async () => {
      const { user } = await toReview();

      await user.click(
        screen.getByRole('link', { name: 'Edit business details' }),
      );
      await heading('Business details');

      expect(
        screen.getByRole('button', { name: 'Back to review' }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'Next' }),
      ).not.toBeInTheDocument();
    });

    it('returns to Review after a valid edit', async () => {
      const { user } = await toReview();

      await user.click(screen.getByRole('link', { name: 'Edit about you' }));
      await heading('About you');
      await user.click(screen.getByRole('button', { name: 'Back to review' }));

      expect(await heading('Review & submit')).toHaveFocus();
    });

    it('stays on the screen when an edit is invalid', async () => {
      const { user } = await toReview();

      await user.click(
        screen.getByRole('link', { name: 'Edit business details' }),
      );
      await heading('Business details');
      await user.clear(screen.getByLabelText('Legal business name'));
      await user.click(screen.getByRole('button', { name: 'Back to review' }));

      expect(screen.getByLabelText('Legal business name')).toHaveFocus();
      expect(
        screen.getByLabelText('Legal business name'),
      ).toHaveAccessibleDescription('Legal business name is required');
    });

    it('opens Beneficial owners when an edit pushes the total over 100%', async () => {
      const { user } = await toReview([{ ownership: '50' }]);

      await user.click(screen.getByRole('link', { name: 'Edit about you' }));
      await heading('About you');
      await user.clear(screen.getByLabelText('Ownership (%)'));
      await user.type(screen.getByLabelText('Ownership (%)'), '80');
      await user.click(screen.getByRole('button', { name: 'Back to review' }));

      expect(await heading('Beneficial owners')).toBeInTheDocument();
      expect(
        await screen.findByText(
          "Total ownership is 130%. It can't be over 100%.",
        ),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: 'Back to review' }),
      ).toBeInTheDocument();
    });

    it('opens the first screen that fails when Submit application finds a broken answer', async () => {
      const { router, user } = await toReview();

      await user.click(
        screen.getByRole('link', { name: 'Edit business details' }),
      );
      await heading('Business details');
      await user.clear(screen.getByLabelText('Legal business name'));
      await act(() => router.navigate(-1));
      await heading('Review & submit');
      await user.click(
        screen.getByRole('button', { name: 'Submit application' }),
      );

      // Review shows a Business details section too, so wait for the screen's field.
      expect(
        await screen.findByLabelText('Legal business name'),
      ).toHaveAccessibleDescription('Legal business name is required');
    });

    it('states what submitting means', async () => {
      await toReview();

      expect(
        screen.getByText(
          'By submitting, you confirm these answers are correct.',
        ),
      ).toBeInTheDocument();
    });

    it('submits and locks the answers', async () => {
      const { router, user } = await toReview();

      await user.click(
        screen.getByRole('button', { name: 'Submit application' }),
      );

      expect(
        screen.getByRole('button', { name: /Submit application/ }),
      ).toBeDisabled();
      await sendApplication();
      expect(await heading(afterReview)).toHaveFocus();
      expect(
        screen.queryByRole('button', { name: 'Back' }),
      ).not.toBeInTheDocument();

      await act(() => router.navigate(PATHS.setupReview));

      expect(await heading(afterReview)).toBeInTheDocument();
      expect(
        screen.queryByRole('heading', { name: 'Review & submit' }),
      ).not.toBeInTheDocument();
    });

    it('ignores a taken name at submit after leaving Review', async () => {
      const { router, user } = renderWizard();

      await chooseProvider(user, provider);
      await passSubdomain(user, 'late');
      await heading('Business details');
      await passBusinessDetails(user);
      await heading('Beneficial owners');
      await clickNext(user);
      await heading('Review & submit');
      await user.click(
        screen.getByRole('button', { name: 'Submit application' }),
      );
      await act(() => router.navigate(-1));
      await heading('Beneficial owners');
      await sendApplication();

      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
        'Beneficial owners',
      );
    });

    it('returns to Subdomain when the name is taken at submit', async () => {
      const { user } = renderWizard();

      await chooseProvider(user, provider);
      await passSubdomain(user, 'late');
      await heading('Business details');
      await passBusinessDetails(user);
      await heading('Beneficial owners');
      await clickNext(user);
      await heading('Review & submit');
      await user.click(
        screen.getByRole('button', { name: 'Submit application' }),
      );
      await sendApplication();

      expect(await heading(SUBDOMAIN_HEADING)).toHaveFocus();
      expect(
        screen.getByLabelText('Portal address'),
      ).toHaveAccessibleDescription(
        portalDescription(
          'late',
          'That portal address is already taken. Enter a different one.',
        ),
      );
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();

      await user.clear(screen.getByLabelText('Portal address'));
      await paste(user, 'Portal address', 'biglaw');
      await user.click(screen.getByRole('button', { name: 'Back to review' }));
      await finishCheck();
      await heading('Review & submit');

      expect(
        valueOf(section('Business details'), 'Legal business name'),
      ).toHaveTextContent('Demo Law PLLC');

      await user.click(
        screen.getByRole('button', { name: 'Submit application' }),
      );
      await sendApplication();

      expect(await heading(afterReview)).toBeInTheDocument();
    });

    it('shows an error and keeps the answers when sending fails', async () => {
      const { user } = await toReview();

      await user.click(screen.getByRole('link', { name: 'Edit about you' }));
      await heading('About you');
      await user.clear(screen.getByLabelText('Email'));
      await paste(user, 'Email', 'error@example.com');
      await user.click(screen.getByRole('button', { name: 'Back to review' }));
      await heading('Review & submit');
      await user.click(
        screen.getByRole('button', { name: 'Submit application' }),
      );
      await sendApplication();

      const alert = await screen.findByRole('alert');

      expect(alert).toHaveTextContent(
        'We could not submit your application. Try again later.',
      );
      expect(alert).toHaveFocus();
      expect(
        screen.getByRole('heading', { level: 1, name: 'Review & submit' }),
      ).toBeInTheDocument();
    });

    it('clears a failed submit once you edit and come back', async () => {
      const { user } = await toReview();

      await user.click(screen.getByRole('link', { name: 'Edit about you' }));
      await heading('About you');
      await user.clear(screen.getByLabelText('Email'));
      await paste(user, 'Email', 'error@example.com');
      await user.click(screen.getByRole('button', { name: 'Back to review' }));
      await heading('Review & submit');
      await user.click(
        screen.getByRole('button', { name: 'Submit application' }),
      );
      await sendApplication();
      await screen.findByRole('alert');
      await user.click(screen.getByRole('link', { name: 'Edit about you' }));
      await heading('About you');
      await user.click(screen.getByRole('button', { name: 'Back to review' }));
      await heading('Review & submit');

      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('closes Back and Edit while sending', async () => {
      const { user } = await toReview();

      await user.click(
        screen.getByRole('button', { name: 'Submit application' }),
      );

      expect(
        screen.queryByRole('button', { name: 'Back' }),
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole('link', { name: 'Edit about you' }),
      ).toHaveAttribute('aria-disabled', 'true');
    });

    it('shows the business details with only the last four EIN digits', async () => {
      await toReview();
      const business = section('Business details');

      expect(valueOf(business, 'Business type')).toHaveTextContent('PLLC');
      expect(valueOf(business, 'Legal business name')).toHaveTextContent(
        'Demo Law PLLC',
      );
      expect(
        within(valueOf(business, 'EIN')).getByText('••-•••6789'),
      ).toBeInTheDocument();
      expect(
        within(valueOf(business, 'EIN')).getByText('ending in 6789'),
      ).toBeInTheDocument();
      expect(valueOf(business, 'Address')).toHaveTextContent(
        '1 Main St Austin, TX 78701',
      );
      expect(valueOf(business, 'Phone')).toHaveTextContent('(555) 123-4567');
      expect(within(business).queryByText(/12-345/)).not.toBeInTheDocument();
    });

    it('leaves out empty optional business fields', async () => {
      await toReview();
      const business = section('Business details');

      expect(
        within(business).queryByText('Doing business as', {
          selector: 'dt',
        }),
      ).not.toBeInTheDocument();
      expect(
        within(business).queryByText('Website', { selector: 'dt' }),
      ).not.toBeInTheDocument();
    });

    it('shows your details with only the last four SSN digits', async () => {
      await toReview();
      const about = section('About you');

      expect(valueOf(about, 'Name')).toHaveTextContent('Ana Ng');
      expect(valueOf(about, 'Email')).toHaveTextContent('lawyer@example.com');
      expect(valueOf(about, 'Job title')).toHaveTextContent('Owner');
      expect(valueOf(about, 'Bar Card number')).toHaveTextContent('12345');
      expect(valueOf(about, 'Ownership')).toHaveTextContent('100%');
      expect(valueOf(about, 'Date of birth')).toHaveTextContent('04/28/1985');
      expect(
        within(valueOf(about, 'SSN')).getByText('•••-••-6789'),
      ).toBeInTheDocument();
      expect(
        within(valueOf(about, 'SSN')).getByText('ending in 6789'),
      ).toBeInTheDocument();
      expect(valueOf(about, 'Home address')).toHaveTextContent(
        '2 Oak St Austin, TX 78702',
      );
      expect(within(about).queryByText(/12345678/)).not.toBeInTheDocument();
    });

    it('shows you as the only owner in the ownership split', async () => {
      await toReview();
      const owners = section('Beneficial owners');

      expect(within(owners).queryByRole('listitem')).not.toBeInTheDocument();
      expect(valueOf(owners, 'Ana Ng')).toHaveTextContent('100%');
      expect(valueOf(owners, 'Total')).toHaveTextContent('100%');
    });

    it("shows every owner's details", async () => {
      await toReview([{ ownership: '40' }]);
      const owners = section('Beneficial owners');
      const [owner] = within(owners).getAllByRole('listitem');

      expect(valueOf(owner, 'Name')).toHaveTextContent('Ben Ortiz');
      expect(valueOf(owner, 'Job title')).toHaveTextContent('Partner');
      expect(valueOf(owner, 'Bar Card number')).toHaveTextContent('67890');
      expect(valueOf(owner, 'Ownership')).toHaveTextContent('40%');
      expect(valueOf(owner, 'Date of birth')).toHaveTextContent('02/03/1979');
      expect(
        within(valueOf(owner, 'SSN')).getByText('•••-••-4321'),
      ).toBeInTheDocument();
      expect(valueOf(owner, 'Home address')).toHaveTextContent(
        '3 Elm St Austin, TX 78703',
      );
      expect(
        within(owner).queryByText('Email', { selector: 'dt' }),
      ).not.toBeInTheDocument();
      expect(valueOf(owners, 'Ana Ng')).toHaveTextContent('60%');
      expect(valueOf(owners, 'Ben Ortiz')).toHaveTextContent('40%');
      expect(valueOf(owners, 'Total')).toHaveTextContent('100%');
    });

    it("leaves out an owner's empty Bar Card number", async () => {
      await toReview([{ barNumber: '', ownership: '40' }]);
      const [owner] = within(section('Beneficial owners')).getAllByRole(
        'listitem',
      );

      expect(
        within(owner).queryByText('Bar Card number', { selector: 'dt' }),
      ).not.toBeInTheDocument();
    });
  });

  describe('step indicator', () => {
    const STEP_TEXT = /^Step \d of \d/;

    const walkTo = async (
      user: ReturnType<typeof userEvent.setup>,
      provider: string,
      target: string,
    ) => {
      await chooseProvider(user, provider);
      await heading(SUBDOMAIN_HEADING);

      const title = () => screen.getByRole('heading', { level: 1 });

      while (title().textContent !== target) {
        const current = title().textContent;

        if (current === SUBDOMAIN_HEADING) {
          await passSubdomain(user);
          continue;
        }

        if (current === 'Business details') {
          await fillBusiness(user);
        } else if (current === 'About you') {
          await fillAbout(user);
        }

        await clickForward(user);
        await waitFor(() =>
          expect(title()).not.toHaveTextContent(current ?? ''),
        );
      }
    };

    it('is hidden on the provider choice and on Set up payments later', async () => {
      const { user } = renderWizard();

      await heading(PROVIDER_HEADING);
      expect(screen.queryByText(STEP_TEXT)).not.toBeInTheDocument();

      await startPath(user, 'Set up payments later');
      await heading('Portal');
      expect(screen.queryByText(STEP_TEXT)).not.toBeInTheDocument();
    });

    it.each([
      ['Usio', SUBDOMAIN_HEADING, 'Step 1 of 5'],
      ['Usio', 'Business details', 'Step 2 of 5'],
      ['Usio', 'About you', 'Step 2 of 5'],
      ['Usio', 'Beneficial owners', 'Step 3 of 5'],
      ['Usio', 'Review & submit', 'Step 4 of 5'],
      ['Usio', 'Portal', 'Step 5 of 5'],
    ])('%s on %s shows "%s"', async (provider, target, text) => {
      const { user } = renderWizard();

      await walkTo(user, provider, target);

      const step = screen.getByText(text);

      // Read right after the heading that receives focus.
      expect(
        screen
          .getByRole('heading', { level: 1 })
          .compareDocumentPosition(step) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });
  });

  describe('navigation guard', () => {
    it.each([PATHS.setupBusiness, PATHS.setupReview])(
      'opens %s on the provider choice',
      async (path) => {
        renderWizard(path);

        expect(await heading(PROVIDER_HEADING)).toBeInTheDocument();
      },
    );

    it('starts at the provider choice again on a later visit', async () => {
      const { user } = renderWizard();

      await startPath(user, 'Usio');
      await heading('Business details');
      cleanup();
      renderWizard();

      expect(await heading(PROVIDER_HEADING)).toBeInTheDocument();
      expect(screen.getByRole('radio', { name: 'Usio' })).not.toBeChecked();
    });

    it('redirects a screen past the furthest one reached', async () => {
      const { router, user } = renderWizard();

      await startPath(user, 'Usio');
      await heading('Business details');
      await act(() => router.navigate(PATHS.setupReview));

      expect(await heading('Business details')).toBeInTheDocument();
    });

    it('redirects a screen that is not on the chosen path', async () => {
      const { router, user } = renderWizard();

      await startPath(user, 'Set up payments later');
      await heading('Portal');
      await act(() => router.navigate(PATHS.setupBusiness));

      expect(await heading('Portal')).toBeInTheDocument();
    });

    it('moves one screen per double-click on Next', async () => {
      const { user } = renderWizard();

      await startPath(user, 'Usio');
      await heading('Business details');
      await passBusinessDetails(user);
      await heading('Beneficial owners');
      await user.dblClick(screen.getByRole('button', { name: 'Next' }));

      expect(await heading('Review & submit')).toBeInTheDocument();
      await vi.advanceTimersByTimeAsync(100);
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
        'Review & submit',
      );
    });

    it('restarts progress when the provider changes', async () => {
      const { router, user } = renderWizard();

      await startPath(user, 'Usio');
      await heading('Business details');
      await passBusinessDetails(user);
      await heading('Beneficial owners');
      await act(() => router.navigate(-1));
      await heading('About you');
      await act(() => router.navigate(-1));
      await heading('Business details');
      await act(() => router.navigate(-1));
      await heading(SUBDOMAIN_HEADING);
      await act(() => router.navigate(-1));
      await chooseProvider(user, LATER);
      await heading(SUBDOMAIN_HEADING);
      await act(() => router.navigate(-1));
      await startPath(user, 'Usio');
      await heading('Business details');
      await act(() => router.navigate(PATHS.setupOwners));

      expect(await heading('Business details')).toBeInTheDocument();
    });
  });
});
