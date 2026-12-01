// Free trial (founder, Dec 2026): only the first chapter at Level 1 is open.
// Same rule as the server's lockedForTrial in routes/path.js.
export function lockedForTrial(path, chapterKey, level = 1) {
  return chapterKey !== path?.chapters?.[0]?.key || Number(level) > 1;
}

// Plan from GET /api/chat/usage: 'pro' (paid or pilot) | 'trial' | 'ended';
// null when unknown (then nothing shows a lock or a Go Pro tag).
export function planFromUsage(u) {
  if (!u || typeof u !== 'object' || !('isPremium' in u)) return null;
  if (u.isPremium || u.hasPilotAccess || u.plan === 'pro') return 'pro';
  if (u.plan) return u.plan;
  return u.trialDaysRemaining > 0 ? 'trial' : 'ended';
}
