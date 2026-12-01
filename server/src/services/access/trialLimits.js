// Free-trial limits (founder, Dec 2026): the 14-day trial is "slightly
// strict, with locked things visible" so athletes want Arjun Pro.
//   - Coach chat: TRIAL_DAILY_MESSAGES athlete messages per India day.
//   - Training plan: only the first chapter, Level 1.
//   - Weekly reviews and Arjun's AI extras (Pressure Reset note, Self-Talk
//     card generation, AI-worded routine suggestions): Pro only.
// "Pro" = paid tier OR an active founder pilot grant. Safety always wins: a
// message the safety screen flags is never blocked by the daily limit, so the
// athlete still gets the helplines.

const TRIAL_DAILY_MESSAGES = 10;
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

// Middleware for AI extras that are Pro-only during the trial.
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

module.exports = { TRIAL_DAILY_MESSAGES, isProUser, startOfIndiaDay, countMessagesToday, createTrialDailyLimit, createRequirePro };
