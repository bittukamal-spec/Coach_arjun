// Delete your account without the app (founder, Dec 2026 — Google Play
// requires a web page for this). Public, rate-limited:
//   POST /request {email}  → if an account uses that email, email a one-use
//                            link (24 h). Always answers { ok: true } so it
//                            never reveals whether an email has an account.
//   POST /check   {token}  → { valid } (the page asks "are you sure?" first)
//   POST /confirm {token}  → deletes the account (services/account/deleteAccount.js)
const crypto = require('crypto');
const express = require('express');

const LINK_HOURS = 24;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const hash = (t) => crypto.createHash('sha256').update(String(t)).digest('hex');
const cleanToken = (t) => (typeof t === 'string' && /^[a-f0-9]{64}$/.test(t) ? t : null);

function linkFor(token, env = process.env) {
  const base = env.CLIENT_URL ? env.CLIENT_URL.split(',')[0].trim().replace(/\/$/, '') : 'https://coacharjun.in';
  return `${base}/delete-account?token=${token}`;
}

function createAccountDeletionRouter({ prisma, sendLink, deleteAccount, limiter = (_q, _s, n) => n(), now = () => new Date() }) {
  const router = express.Router();

  async function findValid(token) {
    const t = cleanToken(token);
    if (!t) return null;
    const row = await prisma.accountDeletionToken.findUnique({ where: { tokenHash: hash(t) } });
    if (!row || row.expiresAt <= now()) return null;
    return row;
  }

  router.post('/request', limiter, async (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!EMAIL_RE.test(email) || email.length > 200) return res.status(400).json({ error: 'INVALID_EMAIL' });
    try {
      const user = await prisma.user.findUnique({ where: { email }, select: { id: true, name: true, email: true } });
      if (user) {
        const token = crypto.randomBytes(32).toString('hex');
        await prisma.accountDeletionToken.deleteMany({ where: { userId: user.id } });
        await prisma.accountDeletionToken.create({
          data: { userId: user.id, tokenHash: hash(token), expiresAt: new Date(now().getTime() + LINK_HOURS * 3600 * 1000) },
        });
        try {
          await sendLink(user.email, user.name, linkFor(token));
        } catch (err) {
          console.error('[account-deletion] email failed:', err?.message);
        }
      }
      res.json({ ok: true });
    } catch (err) {
      console.error('[account-deletion] request error:', err?.message);
      res.status(500).json({ error: 'Server error' });
    }
  });

  router.post('/check', limiter, async (req, res) => {
    try {
      res.json({ valid: !!(await findValid(req.body?.token)) });
    } catch {
      res.status(500).json({ error: 'Server error' });
    }
  });

  router.post('/confirm', limiter, async (req, res) => {
    try {
      const row = await findValid(req.body?.token);
      if (!row) return res.status(404).json({ error: 'LINK_INVALID' });
      const result = await deleteAccount(prisma, row.userId);
      if (!result) return res.status(404).json({ error: 'LINK_INVALID' });
      res.json({ ok: true, deletedAt: result.deletedAt });
    } catch (err) {
      console.error('[account-deletion] confirm error:', err?.message);
      res.status(500).json({ error: 'Server error' });
    }
  });

  return router;
}

module.exports = { createAccountDeletionRouter, linkFor, hash };
