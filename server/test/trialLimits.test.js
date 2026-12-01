// Free-trial limits (founder, Dec 2026): 10 chat messages per India day for
// trial athletes; Pro (paid or pilot) unlimited; safety-flagged messages are
// never blocked; AI extras are Pro only.
const test = require('node:test');
const assert = require('node:assert/strict');
const { TRIAL_DAILY_MESSAGES, startOfIndiaDay, createTrialDailyLimit, createRequirePro, isProUser } = require('../src/services/access/trialLimits');

const pilot = (u) => !!(u?.pilotAccessUntil && new Date(u.pilotAccessUntil) > new Date());
function fakePrisma(user, count) {
  return {
    user: { findUnique: async () => user },
    message: { count: async () => count },
  };
}
function run(mw, body = { content: 'hello' }) {
  return new Promise((resolve) => {
    const res = { status(c) { this.code = c; return this; }, json(b) { resolve({ code: this.code, body: b }); } };
    mw({ userId: 'u1', body }, res, () => resolve({ next: true }));
  });
}
const noFlag = () => ({ flagged: false });

test('the trial allows 10 messages a day', () => {
  assert.equal(TRIAL_DAILY_MESSAGES, 10);
});

test('a trial athlete under the limit passes; at the limit gets DAILY_LIMIT', async () => {
  const under = createTrialDailyLimit({ prisma: fakePrisma({ tier: 'free' }, 9), hasPilotAccess: pilot, screenSafetyText: noFlag, userSelect: {} });
  assert.deepEqual(await run(under), { next: true });
  const at = createTrialDailyLimit({ prisma: fakePrisma({ tier: 'free' }, 10), hasPilotAccess: pilot, screenSafetyText: noFlag, userSelect: {} });
  const r = await run(at);
  assert.equal(r.code, 429);
  assert.equal(r.body.code, 'DAILY_LIMIT');
  assert.equal(r.body.limit, 10);
});

test('Pro and pilot athletes are never limited', async () => {
  for (const user of [{ tier: 'premium' }, { tier: 'free', pilotAccessUntil: new Date(Date.now() + 864e5) }]) {
    const mw = createTrialDailyLimit({ prisma: fakePrisma(user, 999), hasPilotAccess: pilot, screenSafetyText: noFlag, userSelect: {} });
    assert.deepEqual(await run(mw), { next: true });
  }
});

test('a safety-flagged message is never blocked by the limit, so helplines still reach the athlete', async () => {
  const mw = createTrialDailyLimit({ prisma: fakePrisma({ tier: 'free' }, 50), hasPilotAccess: pilot, screenSafetyText: () => ({ flagged: true }), userSelect: {} });
  assert.deepEqual(await run(mw, { content: 'something worrying' }), { next: true });
});

test('a database error fails open', async () => {
  const mw = createTrialDailyLimit({ prisma: { user: { findUnique: async () => { throw new Error('db'); } } }, hasPilotAccess: pilot, screenSafetyText: noFlag, userSelect: {} });
  assert.deepEqual(await run(mw), { next: true });
});

test('requirePro: trial gets PRO_REQUIRED, Pro passes', async () => {
  const no = createRequirePro({ prisma: fakePrisma({ tier: 'free' }, 0), hasPilotAccess: pilot, userSelect: {} });
  const r = await run(no);
  assert.equal(r.code, 403);
  assert.equal(r.body.code, 'PRO_REQUIRED');
  const yes = createRequirePro({ prisma: fakePrisma({ tier: 'premium' }, 0), hasPilotAccess: pilot, userSelect: {} });
  assert.deepEqual(await run(yes), { next: true });
  assert.equal(isProUser({ tier: 'free' }, pilot), false);
});

test('the day resets at midnight India time', () => {
  // 2026-12-01 20:00 UTC = 2026-12-02 01:30 IST → day starts 2026-12-01 18:30 UTC.
  assert.equal(startOfIndiaDay(new Date('2026-12-01T20:00:00Z')).toISOString(), '2026-12-01T18:30:00.000Z');
  assert.equal(startOfIndiaDay(new Date('2026-12-01T10:00:00Z')).toISOString(), '2026-11-30T18:30:00.000Z');
});

test('trial quotas (founder, Dec 2026): every feature open, in small amounts', () => {
  const { TRIAL_QUOTAS } = require('../src/services/access/trialLimits');
  assert.deepEqual(TRIAL_QUOTAS, { pathChapters: 2, selfTalkCards: 2, routines: 2, resetNotes: 3, journalReviews: 3, weeklyReviews: 1 });
});

test('wiring: chat limit, and each quota checked where things are created', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const src = (f) => fs.readFileSync(path.join(__dirname, '../src/routes', f), 'utf8');
  assert.match(src('chat.js'), /router\.post\('\/message', authenticate, aiLimiter, requireGuardianConsent, checkFreeLimit, trialDailyLimit,/);
  assert.match(src('bodyReset.js'), /TRIAL_QUOTAS\.resetNotes/);
  assert.match(src('selfTalk.js'), /trialLimitResponse\(res, 'selfTalkCards'\)/);
  assert.match(src('routines.js'), /trialLimitResponse\(res, 'routines'\)/);
  assert.match(src('mindJournal.js'), /TRIAL_QUOTAS\.journalReviews/);
  assert.match(src('weeklyReports.js'), /TRIAL_QUOTAS\.weeklyReviews/);
});
