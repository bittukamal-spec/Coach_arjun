// Rendered behaviour of the public website (Playbook redesign, Nov 2026):
// the main action opens the free-pilot apply form (Dec 2026; the menu keeps the Download-the-app pop-up), sign-in stays in the header, no prices on
// the home page, the Premium box opens /premium → /plans, and the FAQ is an
// accordion.

import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';

let language = 'en';
vi.mock('../src/contexts/AuthContext', () => ({
  useAuth: () => ({ user: null, token: null, language, toggleLanguage: vi.fn() }),
}));

const { default: LandingPage } = await import('../src/pages/LandingPage.jsx');
const { default: PremiumPage } = await import('../src/pages/site/PremiumPage.jsx');
const { default: PlansPage } = await import('../src/pages/site/PlansPage.jsx');

function Where() {
  const { pathname, search } = useLocation();
  return <p>ROUTE:{pathname}{search}</p>;
}

function renderAt(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/premium" element={<PremiumPage />} />
        <Route path="/plans" element={<PlansPage />} />
        <Route path="/auth" element={<Where />} />
        <Route path="*" element={<Where />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => { language = 'en'; });
afterEach(cleanup);

describe('website', () => {
  test('one h1 with the approved headline', () => {
    renderAt('/');
    const h1 = screen.getAllByRole('heading', { level: 1 });
    expect(h1).toHaveLength(1);
    expect(h1[0].textContent).toBe('Train your mind like a pro.');
  });

  test('Join the free pilot opens the short apply form and sends it', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ ok: true }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    renderAt('/');
    await user.click(screen.getAllByRole('button', { name: /^Join the free pilot/ })[0]);
    const dialog = await screen.findByRole('dialog', { name: 'Join the free pilot' });
    await user.type(within(dialog).getByLabelText('Your name'), 'Riya Sharma');
    await user.type(within(dialog).getByLabelText('Email'), 'riya@example.com');
    await user.type(within(dialog).getByLabelText('Age'), '16');
    await user.type(within(dialog).getByLabelText('Your sport'), 'Cricket');
    await user.click(within(dialog).getByRole('button', { name: 'Apply for a spot' }));
    expect(await within(dialog).findByText("You're on the list!")).toBeTruthy();
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toMatch(/\/api\/pilot\/apply$/);
    expect(JSON.parse(init.body)).toEqual({ name: 'Riya Sharma', email: 'riya@example.com', age: 16, sport: 'Cricket' });
    vi.unstubAllGlobals();
  });

  test('the apply form stops under-13s before sending', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    renderAt('/');
    await user.click(screen.getAllByRole('button', { name: /^Join the free pilot/ })[0]);
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText('Age'), '11');
    expect(within(dialog).getByText('Arjun is for athletes aged 13 and above.')).toBeTruthy();
    expect(within(dialog).getByRole('button', { name: 'Apply for a spot' }).disabled).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  test('the menu still opens the Download-the-app pop-up; Continue in the browser opens sign-up', async () => {
    const user = userEvent.setup();
    renderAt('/');
    await user.click(screen.getByRole('button', { name: 'Open menu' }));
    await user.click(screen.getByRole('button', { name: 'Install the app' }));
    const dialog = await screen.findByRole('dialog', { name: 'Get the Arjun app' });
    await user.click(within(dialog).getByRole('button', { name: 'Continue in the browser' }));
    expect(await screen.findByText('ROUTE:/auth?tab=signup')).toBeTruthy();
  });

  test('the apply pop-up closes with the close button', async () => {
    const user = userEvent.setup();
    renderAt('/');
    await user.click(screen.getAllByRole('button', { name: /^Join the free pilot/ })[0]);
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  test('Sign in in the menu opens sign-in', async () => {
    const user = userEvent.setup();
    renderAt('/');
    await user.click(screen.getByRole('button', { name: 'Open menu' }));
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('ROUTE:/auth?tab=signin')).toBeTruthy();
  });

  test('no price is shown on the home page', () => {
    const { container } = renderAt('/');
    expect(container.textContent).not.toMatch(/₹/);
  });

  test('"What\'s in Premium?" opens the Free vs Premium page', async () => {
    const user = userEvent.setup();
    renderAt('/');
    await user.click(screen.getByTestId('site-premium-link'));
    expect(await screen.findByRole('heading', { level: 1, name: 'Play with a calmer, sharper mind.' })).toBeTruthy();
  });

  test('FAQ rows open and close; the first is open to start', async () => {
    const user = userEvent.setup();
    renderAt('/');
    const first = screen.getByRole('button', { name: 'How does the free pilot work?' });
    expect(first.getAttribute('aria-expanded')).toBe('true');
    const second = screen.getByRole('button', { name: 'Does it actually work?' });
    await user.click(second);
    expect(second.getAttribute('aria-expanded')).toBe('true');
    expect(first.getAttribute('aria-expanded')).toBe('false');
    await user.click(second);
    expect(second.getAttribute('aria-expanded')).toBe('false');
  });

  test('the hero phone shows a screen and the dots switch screens', async () => {
    const user = userEvent.setup();
    renderAt('/');
    const phone = screen.getByTestId('site-hero-phone');
    expect(phone.getAttribute('data-screen')).toBe('0');
    await user.click(screen.getByRole('button', { name: 'Show screen 3' }));
    expect(phone.getAttribute('data-screen')).toBe('2');
    expect(screen.getByRole('button', { name: 'Show screen 3' }).getAttribute('aria-pressed')).toBe('true');
  });
});

describe('Free vs Premium and plans', () => {
  test('the Premium page shows the yearly price and links to all plans', async () => {
    const user = userEvent.setup();
    renderAt('/premium');
    expect(screen.getByText(/Then ₹1,999\/year \(about ₹167\/month\)/)).toBeTruthy();
    const table = screen.getByTestId('premium-table');
    expect(within(table).getAllByRole('img', { name: 'Included' }).length).toBeGreaterThan(6);
    await user.click(screen.getByRole('link', { name: 'See all plans' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Choose your plan' })).toBeTruthy();
  });

  test('plans: full year is chosen by default, one season costs ₹1,499 for 6 months, and the choice carries to sign-up', async () => {
    const user = userEvent.setup();
    renderAt('/plans');
    const yearly = screen.getByRole('radio', { name: /Full year/ });
    const monthly = screen.getByRole('radio', { name: /One season/ });
    expect(yearly.getAttribute('aria-checked')).toBe('true');
    expect(yearly.textContent).toMatch(/save 33%/i);
    expect(yearly.textContent).toMatch(/Only ₹500 more than one season/);
    expect(monthly.textContent).toMatch(/₹1,499 for 6 months/);
    expect(monthly.textContent).toMatch(/₹250/);
    await user.click(monthly);
    expect(monthly.getAttribute('aria-checked')).toBe('true');
    await user.click(screen.getByRole('button', { name: 'Start 14 days free' }));
    expect(await screen.findByText('ROUTE:/auth?tab=signup&plan=monthly')).toBeTruthy();
  });
});
