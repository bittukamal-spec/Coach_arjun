// Free trial (founder, Dec 2026): chapters 1–2 at Level 1 are open.
// Same rule as the server's lockedForTrial in routes/path.js.
export const TRIAL_PATH_CHAPTERS = 2;
export function lockedForTrial(path, chapterKey, level = 1) {
  const index = (path?.chapters || []).findIndex(c => c.key === chapterKey);
  return index < 0 || index >= TRIAL_PATH_CHAPTERS || Number(level) > 1;
}

// Plan from GET /api/chat/usage: 'pro' (paid or pilot) | 'trial' | 'ended';
// null when unknown (then nothing shows a lock or a Go Pro tag).
export function planFromUsage(u) {
  if (!u || typeof u !== 'object' || !('isPremium' in u)) return null;
  if (u.isPremium || u.hasPilotAccess || u.plan === 'pro') return 'pro';
  if (u.plan) return u.plan;
  return u.trialDaysRemaining > 0 ? 'trial' : 'ended';
}
