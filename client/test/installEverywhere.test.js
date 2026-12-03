import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('the install prompt is caught once at start-up and shared', () => {
  assert.match(read('src/main.jsx'), /startInstallPromptCapture\(\);/);
  assert.match(read('src/pages/LandingPage.jsx'), /useInstallPrompt\(\)/);
});

test('1. the invite email says how to get the app', async () => {
  const email = readFileSync(new URL('../../server/src/services/email.js', import.meta.url), 'utf8');
  const fn = email.slice(email.indexOf('async function sendPilotInviteEmail'));
  assert.match(fn, /Get the Arjun app on your phone/);
  assert.match(fn, /Install app/);
  assert.match(fn, /Add to Home Screen/);
  assert.match(fn, /\/install/);
});

test('2. a new account sees "Add Arjun to your home screen" once', () => {
  assert.match(read('src/pages/AuthPage.jsx'), /if \(tab === 'signup'\) \{ try \{ localStorage\.setItem\(INSTALL_AFTER_SIGNUP_KEY, '1'\)/);
  const c = read('src/components/site/InstallAfterSignup.jsx');
  assert.match(c, /localStorage\.removeItem\(INSTALL_AFTER_SIGNUP_KEY\)/);
  assert.match(c, /if \(!isInstalledApp\(\)\) setOpen\(true\)/);
  assert.match(read('src/App.jsx'), /<InstallAfterSignup user=\{user\} \/>/);
});

test('3. coacharjun.in/install opens the Download-the-app pop-up', () => {
  assert.match(read('src/App.jsx'), /<Route path="\/install" element=\{<InstallPage \/>\} \/>/);
  assert.match(read('src/components/WebsiteLightTheme.jsx'), /'\/install'/);
});

test('4. after applying, a button gets the app ready', () => {
  const f = read('src/components/site/ApplyForm.jsx');
  assert.match(f, /installT\.afterApply\.button/);
  assert.match(read('src/components/site/ApplySheet.jsx'), /installT=\{installT\}/);
  assert.match(read('src/pages/AuthPage.jsx'), /<ApplyForm t=\{ta\} installT=/);
});
