import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

function fakeStorage() {
  const m = new Map();
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
}

test('Play app is recognised from ?src=play or our own app package, never from other apps', async () => {
  globalThis.sessionStorage = fakeStorage();
  const { detectPlayApp, isPlayApp, proStrings, PLAY_APP_PACKAGE } = await import('../src/utils/storeApp.js');
  detectPlayApp('', 'android-app://com.google.android.gm/');
  assert.equal(isPlayApp(), false, 'a link opened from Gmail is not the Play app');
  // On the website the trial lines may say Go Pro…
  assert.match(proStrings('en').routinesFull(2), /Go Pro/);
  // …inside the Play app they never do.
  detectPlayApp('?src=play', '');
  assert.equal(isPlayApp(), true);
  for (const v of Object.values(proStrings('en'))) {
    const s = typeof v === 'function' ? v(2) : typeof v === 'string' ? v : '';
    if (s && v !== proStrings('en').goPro) assert.doesNotMatch(s, /Go Pro/, s);
  }
  globalThis.sessionStorage = fakeStorage();
  detectPlayApp('', `android-app://${PLAY_APP_PACKAGE}/`);
  assert.equal(isPlayApp(), true);
  delete globalThis.sessionStorage;
});

test('inside the Play app: no Go Pro buttons, no plans/checkout/refund pages, no prices link', () => {
  assert.match(read('src/main.jsx'), /detectPlayApp\(\);/);
  assert.match(read('src/components/pro/GoProTag.jsx'), /if \(isPlayApp\(\)\) return null;/);
  assert.match(read('src/components/pro/ProLockedScreen.jsx'), /\{!isPlayApp\(\) && <button type="button" onClick=\{\(\) => navigate\('\/pricing'\)\}/);
  const app = read('src/App.jsx');
  for (const p of ['premium', 'pro', 'plans', 'refund']) assert.match(app, new RegExp(`path="/${p}" element=\\{<NoPaymentsInPlayApp>`));
  assert.match(app, /path="\/pricing"\s*element=\{\s*<NoPaymentsInPlayApp>/);
  assert.match(app, /path="\/payment-success"\s*element=\{\s*<NoPaymentsInPlayApp>/);
  const chat = read('src/pages/ChatPage.jsx');
  let at = -1; let n = 0;
  while ((at = chat.indexOf("navigate('/pricing')", at + 1)) !== -1) {
    n += 1;
    assert.match(chat.slice(Math.max(0, at - 160), at), /!playApp && /, 'every Coach Go Pro button is hidden in the Play app');
  }
  assert.equal(n, 2);
  assert.match(read('src/pages/AccountPage.jsx'), /\{!isPlayApp\(\) && \(\s*<button onClick=\{\(\) => navigate\('\/pricing'\)\}/);
  assert.match(read('src/components/path/PathSection.jsx'), /\{!isPlayApp\(\) && <button type="button" onClick=\{\(\) => navigate\('\/pricing'\)\}/);
  const landing = read('src/pages/LandingPage.jsx');
  assert.match(landing, /\{!playApp && \(\s*<Link to="\/premium"/);
  assert.match(landing, /\{!playApp && <Link to="\/refund"/);
  assert.match(landing, /t\.faqs\.filter\(f => !f\.payment\)/);
});
