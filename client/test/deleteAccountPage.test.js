import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('public /delete-account page: in-app steps, email-a-link form, are-you-sure step', () => {
  const page = read('src/pages/DeleteAccountPage.jsx');
  assert.match(page, /\/api\/account-deletion\/request/);
  assert.match(page, /\/api\/account-deletion\/check/);
  assert.match(page, /\/api\/account-deletion\/confirm/);
  assert.match(page, /t\.inAppSteps\.map/);
  const app = read('src/App.jsx');
  assert.match(app, /<Route path="\/delete-account" element=\{<DeleteAccountPage \/>\} \/>/);
  assert.match(read('src/components/WebsiteLightTheme.jsx'), /'\/delete-account'/);
  assert.match(read('src/pages/LandingPage.jsx'), /<Link to="\/delete-account"/);
});
