// Arjun's first message to a brand-new athlete (founder, Dec 2026).
//
// Written from fixed rules — no AI call — out of what the athlete told the
// app: sport + role, the focus they picked, where they notice pressure first
// and their Mind Challenge result (or a nudge to take it, with a tap card).
// Saved once, as a real assistant Message, so Coach sees it in history and
// carries on from it. "Once" = the athlete has no chat messages at all;
// the check and the write run under a lock on the athlete's own User row,
// so two screens opening at once still give one welcome.

const { FOCUS_ACTION_LABEL } = require('../../profile/ruleConfig');
const { loadPersonal } = require('../path/personal');
const { scoreChallenge } = require('../path/mindChallenge');

const SPORTS = new Set(['cricket', 'football', 'badminton', 'athletics', 'wrestling', 'boxing', 'kabaddi', 'tennis', 'hockey', 'swimming']);
// Roles that read well as "as a …" (stored on User.position as display text).
const ROLES = {
  batter: 'a batter', bowler: 'a bowler', 'all-rounder': 'an all-rounder', wicketkeeper: 'a wicketkeeper',
  goalkeeper: 'a goalkeeper', defender: 'a defender', midfielder: 'a midfielder', forward: 'a forward',
};
const SIGNAL = { body: 'your body', thoughts: 'your thoughts', feelings: 'your feelings' };
// Same names as the training plan chapters (translations `path.chapters`).
const SKILL_NAME = {
  calm: 'Calm body', focus: 'Focus', confidence: 'Confidence',
  routine: 'Same every time', bounce: 'Bounce back', picture: 'Picture it',
};

const lowerFirst = (s) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s);

function firstName(name) {
  const n = String(name || '').trim().split(/\s+/)[0] || '';
  return /^[\p{L}][\p{L}'.-]{0,29}$/u.test(n) ? n : '';
}

// Pure: every input is optional; anything unknown is simply left out.
function buildWelcomeText({ name, sport, position, priorityId, firstSignal, challenge } = {}) {
  const fn = firstName(name);
  const parts = [fn ? `Hi ${fn}, I'm Arjun, your mental coach.` : "Hi, I'm Arjun, your mental coach."];

  const sportKey = String(sport || '').trim().toLowerCase();
  const role = ROLES[String(position || '').trim().toLowerCase()];
  const goal = FOCUS_ACTION_LABEL[priorityId]?.en;
  const known = [];
  if (SPORTS.has(sportKey)) known.push(role ? `you play ${sportKey} as ${role}` : `you play ${sportKey}`);
  if (goal) known.push(`your main goal is to ${lowerFirst(goal)}`);
  let about = '';
  if (known.length) about = `Here's what I know so far: ${known.join(', and ')}.`;
  if (SIGNAL[firstSignal]) about += `${about ? ' ' : ''}You usually notice pressure first in ${SIGNAL[firstSignal]}.`;
  if (about) parts.push(about);

  if (challenge?.levels) {
    const strongest = SKILL_NAME[challenge.strongest];
    const build = SKILL_NAME[challenge.focusSkill] || SKILL_NAME[challenge.growFirst];
    if (strongest && build && strongest !== build) {
      parts.push(`Your Mind Challenge shows ${strongest} is your strongest skill right now, and ${build} is the one to build. We'll start there.`);
    } else if (build) {
      parts.push(`Thanks for doing the Mind Challenge. We'll start by building ${build}.`);
    }
  } else {
    parts.push("You haven't done the Mind Challenge yet. It shows me your strongest mental skill and the one to work on, so I can coach you better. Give it a go when you have a few minutes. [APP:mind-challenge]");
  }

  parts.push('You can talk to me about anything in your game, in English or Hinglish. If anything in the app is unclear, like what a tool does, how your training plan works or how to use this chat, just ask me.');
  parts.push("What's on your mind today?");
  return parts.join('\n\n');
}

class WelcomeSessionError extends Error {}

async function loadWelcomeFacts(client, userId, user) {
  const [profile, personal, challengeRow] = await Promise.all([
    client.startingPerformanceProfile.findFirst({
      where: { userId }, orderBy: { updatedAt: 'desc' },
      select: { agreedPriorityId: true, suggestedPriorityId: true },
    }).catch(() => null),
    loadPersonal(client, userId),
    client.mindChallengeResult.findFirst({ where: { userId }, orderBy: { createdAt: 'desc' } }).catch(() => null),
  ]);
  let challenge = null;
  if (challengeRow?.points) {
    const s = scoreChallenge(challengeRow.points);
    challenge = { levels: s.levels, strongest: s.strongest, growFirst: s.growFirst, focusSkill: challengeRow.focusSkill || null };
  }
  return {
    name: user.name, sport: user.sport, position: user.position,
    priorityId: profile?.agreedPriorityId || profile?.suggestedPriorityId || null,
    firstSignal: personal?.firstSignal || null,
    challenge,
  };
}

// Returns { claimed: true, message } the first time, else { claimed: false }.
async function claimWelcome(prisma, { userId, chatSessionId }) {
  const session = await prisma.chatSession.findFirst({ where: { id: chatSessionId, userId }, select: { id: true } });
  if (!session) throw new WelcomeSessionError('not found');

  return prisma.$transaction(async (tx) => {
    const rows = await tx.$queryRaw`SELECT "id", "name", "sport", "position" FROM "User" WHERE "id" = ${userId} FOR UPDATE`;
    if (!rows?.length) return { claimed: false };
    const already = await tx.message.count({ where: { userId } });
    if (already > 0) return { claimed: false };
    const facts = await loadWelcomeFacts(tx, userId, rows[0]);
    const message = await tx.message.create({
      data: { userId, role: 'assistant', content: buildWelcomeText(facts), chatSessionId, sessionType: null },
      select: { id: true, role: true, content: true, createdAt: true },
    });
    return { claimed: true, message };
  });
}

module.exports = { buildWelcomeText, claimWelcome, WelcomeSessionError };
