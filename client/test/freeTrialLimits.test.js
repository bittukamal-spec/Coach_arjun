// Free trial (founder, Dec 2026): 10 chat messages a day, Chapter 1 only,
// Weekly reviews + Self-Talk Card builder are Pro; locks stay visible with
// Go Pro buttons; Pro (paid or pilot) sees none of it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lockedForTrial, planFromUsage } from '../src/utils/trialLock.js';
import { translations } from '../src/i18n/translations.js';

const src = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8');

test('only the first chapter at Level 1 is open in the trial', () => {
  const path = { chapters: [{ key: 'calm' }, { key: 'focus' }] };
  assert.equal(lockedForTrial(path, 'calm', 1), false);
  assert.equal(lockedForTrial(path, 'calm', 2), true);
  assert.equal(lockedForTrial(path, 'focus', 1), true);
});

test('plan comes from the server: pro (paid or pilot), trial or ended; unknown shows nothing', () => {
  assert.equal(planFromUsage({ isPremium: true }), 'pro');
  assert.equal(planFromUsage({ isPremium: false, hasPilotAccess: true }), 'pro');
  assert.equal(planFromUsage({ isPremium: false, hasPilotAccess: false, plan: 'trial' }), 'trial');
  assert.equal(planFromUsage({ isPremium: false, hasPilotAccess: false, trialDaysRemaining: 0 }), 'ended');
  assert.equal(planFromUsage(null), null);
  assert.equal(planFromUsage({ chapters: [] }), null, 'a non-usage response never locks anything');
});

test('Go Pro shows on Home, Coach, Train, Tools, Weekly reviews, Self-Talk and Settings', () => {
  assert.match(src('pages/Dashboard.jsx'), /\{locked && <GoProTag \/>\}/);
  assert.match(src('pages/ChatPage.jsx'), /t\.messagesLeft\(leftToday, dailyLimit\)/);
  assert.match(src('pages/ChatPage.jsx'), /body\.code === 'DAILY_LIMIT'/);
  assert.match(src('components/path/PathSection.jsx'), /data-testid="path-pro-lock"/);
  assert.match(src('pages/ToolsPage.jsx'), /tool\.key === 'weekly' \|\| tool\.key === 'focusCard'/);
  assert.match(src('pages/WeeklyReviewsPage.jsx'), /if \(locked\) return <ProLockedScreen/);
  assert.match(src('pages/SelfTalkPage.jsx'), /if \(locked\) return <ProLockedScreen/);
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
