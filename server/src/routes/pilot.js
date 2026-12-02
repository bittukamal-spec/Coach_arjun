// Invite-only free pilot (founder, Dec 2026) — public endpoints.
//   POST /api/pilot/apply         { name, email, age, sport } → { ok: true }
//   GET  /api/pilot/invite/:token → { name, email } for an accepted invite
// The answer to /apply never says whether the email had applied before.
const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { applyLimiter } = require('../middleware/rateLimits');
const { cleanApplication, createApplicationStore } = require('../services/pilot/applications');

function createPilotRouter({ store, limiter = applyLimiter } = {}) {
  const router = express.Router();
  let s = store;
  const getStore = () => (s ||= createApplicationStore(new PrismaClient()));

  router.post('/apply', limiter, async (req, res) => {
    const check = cleanApplication(req.body);
    if (check.error) return res.status(check.code === 'AGE_BLOCKED' ? 403 : 400).json({ error: check.error, ...(check.code ? { code: check.code } : {}) });
    try {
      await getStore().apply(check.value);
      return res.json({ ok: true });
    } catch (err) {
      console.error('[pilot] apply error:', err?.message);
      return res.status(500).json({ error: 'Something went wrong. Please try again.' });
    }
  });

  router.get('/invite/:token', async (req, res) => {
    try {
      const app = await getStore().findInvite(req.params.token);
      if (!app) return res.status(404).json({ error: 'This invite link is not valid any more.' });
      return res.json({ name: app.name, email: app.email });
    } catch {
      return res.status(500).json({ error: 'Server error' });
    }
  });

  return router;
}

module.exports = createPilotRouter();
module.exports.createPilotRouter = createPilotRouter;
