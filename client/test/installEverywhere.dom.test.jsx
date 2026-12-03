import { describe, test, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { translations } from '../src/i18n/translations';

const { default: InstallPage } = await import('../src/pages/InstallPage.jsx');
const { default: InstallAfterSignup } = await import('../src/components/site/InstallAfterSignup.jsx');
const { default: ApplyForm } = await import('../src/components/site/ApplyForm.jsx');

afterEach(() => { cleanup(); vi.unstubAllGlobals(); localStorage.clear(); });

describe('getting the app', () => {
  test('/install opens the pop-up; leaving goes to the website', async () => {
    const user = userEvent.setup();
    render(<MemoryRouter initialEntries={['/install']}><Routes><Route path="/install" element={<InstallPage />} /><Route path="/" element={<p>WEBSITE</p>} /></Routes></MemoryRouter>);
    const dialog = screen.getByRole('dialog', { name: 'Get the Arjun app' });
    await user.click(within(dialog).getByRole('button', { name: 'Go to the website' }));
    expect(screen.getByText('WEBSITE')).toBeTruthy();
  });

  test('after sign-up the pop-up shows once, and Not now closes it', async () => {
    const user = userEvent.setup();
    localStorage.setItem('arjun_install_after_signup', '1');
    render(<MemoryRouter initialEntries={['/onboarding']}><InstallAfterSignup user={{ id: 'u1' }} /></MemoryRouter>);
    const dialog = await screen.findByRole('dialog', { name: 'Add Arjun to your home screen' });
    await user.click(within(dialog).getByRole('button', { name: 'Not now' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(localStorage.getItem('arjun_install_after_signup')).toBeNull();
  });

  test('no sign-up, no pop-up', () => {
    render(<MemoryRouter initialEntries={['/dashboard']}><InstallAfterSignup user={{ id: 'u1' }} /></MemoryRouter>);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  test('after applying, "Add Arjun to your phone now" opens the steps', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ ok: true }), { status: 200 })));
    const site = translations.en.site;
    render(<ApplyForm t={site.apply} installT={site.install} />);
    await user.type(screen.getByLabelText('Your name'), 'Riya');
    await user.type(screen.getByLabelText('Email'), 'riya@example.com');
    await user.type(screen.getByLabelText('Age'), '16');
    await user.type(screen.getByLabelText('Your sport'), 'Cricket');
    await user.click(screen.getByRole('button', { name: 'Apply for a spot' }));
    await user.click(await screen.findByRole('button', { name: 'Add Arjun to your phone now' }));
    expect(screen.getByRole('dialog', { name: 'Get Arjun ready on your phone' })).toBeTruthy();
  });
});
