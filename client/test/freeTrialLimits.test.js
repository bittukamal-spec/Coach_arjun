// Free trial (founder, Dec 2026): 10 chat messages a day, Chapter 1 only,
// Weekly reviews + Self-Talk Card builder are Pro; locks stay visible with
// Go Pro buttons; Pro (paid or pilot) sees none of it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lockedForTrial, planFromUsage } from '../src/utils/trialLock.js';
import { translations } from '../src/i18n/translations.js';

const src = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8');

test('chapters 1–2 at Level 1 are open in the trial', () => {
  const path = { chapters: [{ key: 'calm' }, { key: 'focus' }, { key: 'confidence' }] };
  assert.equal(lockedForTrial(path, 'calm', 1), false);
  assert.equal(lockedForTrial(path, 'focus', 1), false);
  assert.equal(lockedForTrial(path, 'calm', 2), true);
  assert.equal(lockedForTrial(path, 'confidence', 1), true);
});

test('plan comes from the server: pro (paid or pilot), trial or ended; unknown shows nothing', () => {
  assert.equal(planFromUsage({ isPremium: true }), 'pro');
  assert.equal(planFromUsage({ isPremium: false, hasPilotAccess: true }), 'pro');
  assert.equal(planFromUsage({ isPremium: false, hasPilotAccess: false, plan: 'trial' }), 'trial');
  assert.equal(planFromUsage({ isPremium: false, hasPilotAccess: false, trialDaysRemaining: 0 }), 'ended');
  assert.equal(planFromUsage(null), null);
  assert.equal(planFromUsage({ chapters: [] }), null, 'a non-usage response never locks anything');
});

test('every feature is open in the trial, with small amounts and a Go Pro line at each limit', () => {
  assert.match(src('pages/Dashboard.jsx'), /\{locked && <GoProTag \/>\}/);
  assert.match(src('pages/ChatPage.jsx'), /t\.messagesLeft\(leftToday, dailyLimit\)/);
  assert.match(src('pages/ChatPage.jsx'), /body\.code === 'DAILY_LIMIT'/);
  assert.match(src('components/path/PathSection.jsx'), /data-testid="path-pro-lock"/);
  assert.doesNotMatch(src('pages/ToolsPage.jsx'), /badge:/, 'no tool is locked in the trial');
  assert.match(src('pages/WeeklyReviewsPage.jsx'), /data-testid="weekly-trial"/);
  assert.match(src('pages/SelfTalkPage.jsx'), /if \(trialFull\) return <ProLockedScreen/);
  assert.match(src('pages/RitualPage.jsx'), /data-testid="routines-trial-full"/);
  assert.match(src('pages/BodyResetPage.jsx'), /data-testid="reset-note-trial"/);
  assert.match(src('pages/AccountPage.jsx'), /data-testid="account-go-pro"/);
  for (const page of ['PathChapterPage', 'PathLessonPage', 'PathReflectPage']) {
    assert.match(src('App.jsx'), new RegExp(`<PathProGate><${page} /></PathProGate>`));
  }
});

test('copy: Go Pro / Pro, 10 messages', () => {
  assert.equal(translations.en.pro.goPro, 'Go Pro');
  assert.equal(translations.en.chat.messagesLeft(7, 10), '7 of 10 free messages left today');
  assert.equal(translations.en.chat.dailyLimitReached(10), "You've used your 10 free messages for today.");
});
