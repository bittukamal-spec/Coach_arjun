// Invite-only free pilot (founder, Dec 2026). Plain helpers so node:test can
// check them without JSX.

// The website and sign-up page show the apply form unless the founder opens
// sign-up again (VITE_PILOT_INVITE_ONLY=off, matching PILOT_INVITE_ONLY on
// the server).
export function pilotInviteOnly(env = import.meta.env || {}) {
  return String(env.VITE_PILOT_INVITE_ONLY || 'on').toLowerCase() !== 'off';
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Same rules as the server's cleanApplication: name, email, age 13+, sport.
export function checkApplication({ name, email, age, sport }) {
  const a = Number(age);
  if (!String(name || '').trim()) return 'name';
  if (!EMAIL_RE.test(String(email || '').trim())) return 'email';
  if (!Number.isInteger(a) || a < 1 || a > 60) return 'age';
  if (a < 13) return 'young';
  if (!String(sport || '').trim()) return 'sport';
  return null;
}
