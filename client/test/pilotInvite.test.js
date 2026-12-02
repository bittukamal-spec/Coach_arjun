import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pilotInviteOnly, checkApplication } from '../src/utils/pilotInvite.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('invite-only is on unless VITE_PILOT_INVITE_ONLY=off', () => {
  assert.equal(pilotInviteOnly({}), true);
  assert.equal(pilotInviteOnly({ VITE_PILOT_INVITE_ONLY: 'off' }), false);
});

test('the apply form asks only name, email, age and sport (13+)', () => {
  const ok = { name: 'Riya', email: 'riya@x.in', age: '16', sport: 'Cricket' };
  assert.equal(checkApplication(ok), null);
  assert.equal(checkApplication({ ...ok, age: '12' }), 'young');
  assert.equal(checkApplication({ ...ok, email: 'x' }), 'email');
  assert.equal(checkApplication({ ...ok, sport: '' }), 'sport');
  const form = read('src/components/site/ApplyForm.jsx');
  assert.deepEqual([...form.matchAll(/\sid="apply-(\w+)"/g)].map(m => m[1]), ['name', 'email', 'age', 'sport', 'sports']);
  assert.match(form, /apiFetch\('\/api\/pilot\/apply'/);
});

test('sign-up needs the invite link; without one the apply form shows', () => {
  const auth = read('src/pages/AuthPage.jsx');
  assert.match(auth, /searchParams\.get\('invite'\)/);
  assert.match(auth, /\/api\/pilot\/invite\//);
  assert.match(auth, /const showApply = tab === 'signup' && inviteOnly && !invited;/);
  assert.match(auth, /\.\.\.\(invited && \{ inviteToken \}\)/);
  assert.match(auth, /readOnly=\{tab === 'signup' && invited\}/);
});
