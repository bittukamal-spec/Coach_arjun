// Privacy policy matches what Arjun collects (Google Play data safety, Dec 2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../src/pages/PrivacyPage.jsx', import.meta.url), 'utf8');

test('privacy policy names the data Arjun collects', () => {
  for (const words of [/date of birth/i, /guardian's email/i, /Mind Journal/i, /Mind Challenge/i, /Self-Talk Cards/i, /next match/i, /Razorpay/i]) {
    assert.match(page, words);
  }
});

test('privacy policy explains both ways to delete an account', () => {
  assert.match(page, /Settings → Delete account/);
  assert.match(page, /href="\/delete-account"/);
});

test('privacy policy uses the support address, not a personal one', () => {
  assert.match(page, /support@coacharjun\.in/);
  assert.doesNotMatch(page, /outlook\.com/);
});
