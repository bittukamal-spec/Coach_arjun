// Free-trial limits (founder, Dec 2026): every feature is open in the
// 14-day trial, in small amounts (TRIAL_QUOTAS), so athletes feel the value
// and want Arjun Pro. Coach chat: TRIAL_DAILY_MESSAGES per India day.
// "Pro" = paid tier OR an active founder pilot grant. Safety always wins: a
// message the safety screen flags is never blocked by the daily limit, so the
// athlete still gets the helplines.

const TRIAL_DAILY_MESSAGES = 10;
// Founder, Dec 2026: the trial opens EVERY feature, with small amounts —
// enough to feel real progress in 14 days. Pro: the normal caps.
const TRIAL_QUOTAS = {
  pathChapters: 2,     // chapters 1–2 at Level 1
  selfTalkCards: 2,    // active Self-Talk Cards (Pro: 5)
  routines: 2,         // Mental Routines (Pro: 5)
  resetNotes: 3,       // Arjun's note after the first 3 Pressure Resets
  journalReviews: 3,   // Arjun's reflection on the first 3 journal reflections
  weeklyReviews: 1,    // the first weekly review
};
const IST_OFFSET_MS = 330 * 60 * 1000;

function isProUser(user, hasPilotAccess) {
  return user?.tier === 'premium' || !!hasPilotAccess(user);
}

// Start of the current day in India time, as a UTC Date.
function startOfIndiaDay(now = new Date()) {
  const ist = new Date(now.getTime() + IST_OFFSET_MS);
  ist.setUTCHours(0, 0, 0, 0);
  return new Date(ist.getTime() - IST_OFFSET_MS);
}

async function countMessagesToday(prisma, userId, now = new Date()) {
  return prisma.message.count({
    where: {
      userId,
      role: 'user',
      createdAt: { gte: startOfIndiaDay(now) },
      NOT: { content: { startsWith: '__SESSION:' } },
    },
  });
}

// Middleware for POST /api/chat/message. Runs after checkFreeLimit (so only
// Pro or in-trial athletes reach it).
function createTrialDailyLimit({ prisma, hasPilotAccess, screenSafetyText, userSelect, limit = TRIAL_DAILY_MESSAGES }) {
  return async function trialDailyLimit(req, res, next) {
    try {
      const user = await prisma.user.findUnique({ where: { id: req.userId }, select: userSelect });
      if (isProUser(user, hasPilotAccess)) return next();
      const content = typeof req.body?.content === 'string' ? req.body.content : '';
      if (content && !content.startsWith('__SESSION:') && screenSafetyText(content).flagged) return next();
      const used = await countMessagesToday(prisma, req.userId);
      if (used >= limit) {
        return res.status(429).json({
          error: `You've used your ${limit} free messages for today. Go Pro for unlimited chats with Arjun.`,
          code: 'DAILY_LIMIT',
          limit,
          used,
        });
      }
      return next();
    } catch {
      return next(); // fail open: a DB hiccup never blocks coaching
    }
  };
}

// A trial quota was used up: one response shape for every feature.
function trialLimitResponse(res, feature) {
  return res.status(403).json({
    error: 'You have used your free amount of this. Go Pro for more.',
    code: 'TRIAL_LIMIT',
    feature,
    limit: TRIAL_QUOTAS[feature],
  });
}

// Middleware for features that are Pro-only (kept for future use).
function createRequirePro({ prisma, hasPilotAccess, userSelect }) {
  return async function requirePro(req, res, next) {
    try {
      const user = await prisma.user.findUnique({ where: { id: req.userId }, select: userSelect });
      if (isProUser(user, hasPilotAccess)) return next();
      return res.status(403).json({ error: 'This is an Arjun Pro feature.', code: 'PRO_REQUIRED' });
    } catch {
      return next();
    }
  };
}

module.exports = { TRIAL_DAILY_MESSAGES, TRIAL_QUOTAS, trialLimitResponse, isProUser, startOfIndiaDay, countMessagesToday, createTrialDailyLimit, createRequirePro };
