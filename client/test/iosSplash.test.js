import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('every iPhone gets a start-up picture that matches the launch screen, light and dark', () => {
  const hrefs = [...html.matchAll(/rel="apple-touch-startup-image"[^>]*href="([^"]+)"/g)].map(m => m[1]);
  assert.equal(hrefs.length, 26);
  assert.equal(hrefs.filter(h => h.endsWith('-dark.jpg')).length, 13);
  for (const h of hrefs) assert.ok(existsSync(new URL(`../public${h}`, import.meta.url)), h);
  assert.match(html, /prefers-color-scheme: dark\) and \(device-width: 393px\) and \(device-height: 852px\)/);
});
