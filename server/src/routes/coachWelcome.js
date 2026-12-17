// POST /api/coach-welcome { chatSessionId } — Arjun's first message to a new
// athlete, written from fixed rules (services/coaching/welcomeMessage.js).
// Saved once per athlete; no AI call. Consent-gated like the chat itself.
const express = require('express');
const { PrismaClient } = require('@prisma/client');
const authenticate = require('../middleware/authenticate');
const requireGuardianConsent = require('../middleware/requireGuardianConsent');
const { claimWelcome, WelcomeSessionError } = require('../services/coaching/welcomeMessage');

function createCoachWelcomeRouter({ prisma = new PrismaClient(), auth = [authenticate, requireGuardianConsent] } = {}) {
  const router = express.Router();
  router.post('/', ...auth, async (req, res) => {
    const { chatSessionId } = req.body || {};
    if (!chatSessionId || typeof chatSessionId !== 'string') {
      return res.status(400).json({ error: 'chatSessionId is required' });
    }
    try {
      const result = await claimWelcome(prisma, { userId: req.userId, chatSessionId });
      res.json(result);
    } catch (err) {
      if (err instanceof WelcomeSessionError) return res.status(404).json({ error: 'Chat session not found' });
      console.error('[coach-welcome] error:', err?.message);
      res.status(500).json({ error: 'Server error' });
    }
  });
  return router;
}

module.exports = createCoachWelcomeRouter;
module.exports.createCoachWelcomeRouter = createCoachWelcomeRouter;
