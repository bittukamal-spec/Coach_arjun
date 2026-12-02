// Invite-only free pilot (founder, Dec 2026): validation + store for the
// short public application (name, email, age, sport) and the invite that an
// accepted application gets. Pure rules here; Prisma access via the store.
const crypto = require('crypto');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_AGE = 13;
const MAX_AGE = 60;

function cleanApplication(body = {}) {
  const name = String(body.name || '').replace(/\s+/g, ' ').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const sport = String(body.sport || '').replace(/\s+/g, ' ').trim();
  const age = Number(body.age);
  if (!name || name.length > 60) return { error: 'Please enter your name.' };
  if (!EMAIL_RE.test(email) || email.length > 120) return { error: 'Please enter a valid email address.' };
  if (!Number.isInteger(age) || age > MAX_AGE || age < 1) return { error: 'Please enter your age.' };
  if (age < MIN_AGE) return { error: 'Arjun is for athletes aged 13 and above.', code: 'AGE_BLOCKED' };
  if (!sport || sport.length > 40) return { error: 'Please enter your sport.' };
  return { value: { name, email, age, sport } };
}

function newInviteToken() {
  return crypto.randomBytes(24).toString('hex');
}

// Sign-up stays invite-only unless PILOT_INVITE_ONLY=off (founder switch).
function inviteOnly(env = process.env) {
  return String(env.PILOT_INVITE_ONLY || 'on').toLowerCase() !== 'off';
}

function createApplicationStore(client) {
  return {
    // Same email applying again: keep one row, never reveal its status.
    async apply(value) {
      const existing = await client.pilotApplication.findUnique({ where: { email: value.email } });
      if (existing) return existing;
      return client.pilotApplication.create({ data: value });
    },
    list({ status } = {}) {
      return client.pilotApplication.findMany({
        where: status ? { status } : {},
        orderBy: { createdAt: 'desc' },
        take: 200,
      });
    },
    async accept(id) {
      const app = await client.pilotApplication.findUnique({ where: { id } });
      if (!app) return null;
      if (app.status === 'joined') return app;
      return client.pilotApplication.update({
        where: { id },
        data: { status: 'accepted', decidedAt: new Date(), inviteToken: app.inviteToken || newInviteToken() },
      });
    },
    async decline(id) {
      const app = await client.pilotApplication.findUnique({ where: { id } });
      if (!app) return null;
      if (app.status === 'joined') return app;
      return client.pilotApplication.update({ where: { id }, data: { status: 'declined', decidedAt: new Date() } });
    },
    async findInvite(token) {
      if (!token || typeof token !== 'string' || token.length > 100) return null;
      const app = await client.pilotApplication.findUnique({ where: { inviteToken: token } });
      return app && app.status === 'accepted' ? app : null;
    },
    markJoined(id) {
      return client.pilotApplication.update({ where: { id }, data: { status: 'joined', joinedAt: new Date() } });
    },
  };
}

module.exports = { cleanApplication, newInviteToken, inviteOnly, createApplicationStore, MIN_AGE };
