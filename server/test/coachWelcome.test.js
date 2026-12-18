const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildWelcomeText, claimWelcome, WelcomeSessionError } = require('../src/services/coaching/welcomeMessage');

test('welcome with Mind Challenge: name, sport + role, goal, first signal, strongest + build skill', () => {
  const t = buildWelcomeText({
    name: 'Rohan Sharma', sport: 'football', position: 'Goalkeeper', priorityId: 'after_mistake', firstSignal: 'body',
    challenge: { levels: {}, strongest: 'focus', growFirst: 'confidence', focusSkill: null },
  });
  assert.match(t, /^Hi Rohan, I'm Arjun, your mental coach\./);
  assert.match(t, /you play football as a goalkeeper, and your main goal is to bounce back after mistakes\./);
  assert.match(t, /You usually notice pressure first in your body\./);
  assert.match(t, /Focus is your strongest skill right now, and Confidence is the one to build/);
  assert.match(t, /just ask me\./);
  assert.match(t, /What's on your mind today\?$/);
  assert.doesNotMatch(t, /\[APP:/);
});

test('welcome uses the skill the athlete chose to level up', () => {
  const t = buildWelcomeText({ challenge: { levels: {}, strongest: 'focus', growFirst: 'calm', focusSkill: 'bounce' } });
  assert.match(t, /Bounce back is the one to build/);
});

test('welcome without Mind Challenge nudges with a tap card; unknown facts are left out', () => {
  const t = buildWelcomeText({ name: '', sport: 'my own sport', position: 'captain' });
  assert.match(t, /^Hi, I'm Arjun/);
  assert.doesNotMatch(t, /Here's what I know/);
  assert.match(t, /You haven't done the Mind Challenge yet\..*\[APP:mind-challenge\]/);
});

function fakePrisma({ messages = 0, session = true } = {}) {
  const created = [];
  const tx = {
    $queryRaw: async () => [{ id: 'u1', name: 'Asha', sport: 'cricket', position: 'Bowler' }],
    message: { count: async () => messages + created.length, create: async ({ data }) => { created.push(data); return { id: 'm1', role: data.role, content: data.content, createdAt: new Date() }; } },
    startingPerformanceProfile: { findFirst: async () => ({ agreedPriorityId: 'lose_focus' }) },
    onboardingSession: { findFirst: async () => ({ answers: { first_signal: { answerIds: ['thoughts'] } } }) },
    mindChallengeResult: { findFirst: async () => null },
  };
  return {
    created,
    chatSession: { findFirst: async () => (session ? { id: 's1' } : null) },
    $transaction: async (fn) => fn(tx),
  };
}

test('claimWelcome writes one assistant message for an athlete with no chat yet', async () => {
  const p = fakePrisma();
  const r = await claimWelcome(p, { userId: 'u1', chatSessionId: 's1' });
  assert.equal(r.claimed, true);
  assert.equal(p.created.length, 1);
  assert.equal(p.created[0].role, 'assistant');
  assert.match(p.created[0].content, /you play cricket as a bowler, and your main goal is to regain focus/);
  assert.match(p.created[0].content, /\[APP:mind-challenge\]/);
  const again = await claimWelcome(p, { userId: 'u1', chatSessionId: 's1' });
  assert.equal(again.claimed, false);
  assert.equal(p.created.length, 1);
});

test('claimWelcome never writes when the athlete already has messages, or for a foreign session', async () => {
  const p = fakePrisma({ messages: 3 });
  assert.equal((await claimWelcome(p, { userId: 'u1', chatSessionId: 's1' })).claimed, false);
  assert.equal(p.created.length, 0);
  await assert.rejects(claimWelcome(fakePrisma({ session: false }), { userId: 'u1', chatSessionId: 'x' }), WelcomeSessionError);
});

test('welcome route is consent-gated and mounted; Coach gets the app guide', () => {
  const route = fs.readFileSync(path.join(__dirname, '../src/routes/coachWelcome.js'), 'utf8');
  assert.match(route, /requireGuardianConsent/);
  const index = fs.readFileSync(path.join(__dirname, '../src/index.js'), 'utf8');
  assert.match(index, /app\.use\('\/api\/coach-welcome'/);
  const chat = fs.readFileSync(path.join(__dirname, '../src/routes/chat.js'), 'utf8');
  assert.match(chat, /TOOL_NAMES_NOTE \+ APP_GUIDE_NOTE/);
  const { APP_GUIDE_NOTE } = require('../src/services/path/matchDay');
  for (const w of ['Pressure Reset', 'Mental Routines', 'Mind Warm-up', 'Self-Talk Cards', 'Mind Journal', 'Mind Challenge', 'Start fresh']) {
    assert.ok(APP_GUIDE_NOTE.includes(w), w);
  }
});
