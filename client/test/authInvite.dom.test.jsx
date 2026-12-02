// Invite-only free pilot (Dec 2026): sign-up without an invite shows the apply
// form; with a valid invite link the email is filled in and locked, and the
// invite token goes with the register call.
import { describe, test, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';

vi.mock('../src/contexts/AuthContext', () => ({
  useAuth: () => ({ language: 'en', loginWithUser: vi.fn() }),
}));
const { default: AuthPage } = await import('../src/pages/AuthPage.jsx');

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes><Route path="/auth" element={<AuthPage />} /><Route path="*" element={<p>elsewhere</p>} /></Routes>
    </MemoryRouter>,
  );
}

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('sign-up during the invite-only pilot', () => {
  test('no invite: the apply form shows instead of sign-up; sign-in still works', async () => {
    const user = userEvent.setup();
    renderAt('/auth?tab=signup');
    expect(screen.getByRole('heading', { level: 1, name: 'Arjun is invite-only right now' })).toBeTruthy();
    expect(screen.getByTestId('apply-form')).toBeTruthy();
    expect(screen.queryByLabelText(/password/i)).toBeNull();
    await user.click(screen.getAllByRole('button', { name: 'Sign In' })[0]);
    expect(screen.queryByTestId('apply-form')).toBeNull();
  });

  test('valid invite: email filled in and locked, token sent with sign-up', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn(async (url) => {
      if (String(url).includes('/api/pilot/invite/tok123')) {
        return new Response(JSON.stringify({ name: 'Riya', email: 'riya@example.com' }), { status: 200 });
      }
      return new Response(JSON.stringify({ error: 'stop here' }), { status: 400 });
    });
    vi.stubGlobal('fetch', fetchMock);
    const { container } = renderAt('/auth?tab=signup&invite=tok123');
    expect(await screen.findByRole('heading', { level: 1, name: 'Welcome, Riya! Your spot is ready.' })).toBeTruthy();
    const email = container.querySelector('input[type="email"]');
    expect(email.value).toBe('riya@example.com');
    expect(email.readOnly).toBe(true);
    await user.type(container.querySelector('input[type="date"]'), '2004-05-01');
    await user.type(container.querySelector('input[type="password"]'), 'secret123');
    await user.click(screen.getByRole('button', { name: 'Create Account' }));
    const call = fetchMock.mock.calls.find(([u]) => String(u).includes('/api/auth/register'));
    expect(JSON.parse(call[1].body)).toMatchObject({ email: 'riya@example.com', inviteToken: 'tok123' });
  });

  test('used or wrong invite: says so and shows the apply form', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 404 })));
    renderAt('/auth?tab=signup&invite=bad');
    expect(await screen.findByText(/This invite link doesn't work any more/)).toBeTruthy();
    expect(screen.getByTestId('apply-form')).toBeTruthy();
  });
});
