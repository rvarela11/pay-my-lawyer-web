import { render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { PATHS } from '@/routes/paths.ts';
import { Home } from './Home.tsx';

const renderPage = () => {
  const router = createMemoryRouter([{ element: <Home />, path: PATHS.home }], {
    initialEntries: [PATHS.home],
  });

  render(<RouterProvider router={router} />);
};

describe('Home', () => {
  it('describes each product', () => {
    renderPage();
    const section = within(
      screen.getByRole('region', { name: 'What we offer' }),
    );

    expect(
      section
        .getAllByRole('heading', { level: 3 })
        .map(({ textContent }) => textContent),
    ).toEqual([
      'Payment processing',
      'Billing and invoicing',
      'Client records',
      'Appointment calendar',
    ]);
    expect(
      section.getByText(
        'Send invoices to clients and track what has been paid.',
      ),
    ).toBeVisible();
  });
});
