// Founder-only: invite-only pilot applications (founder, Dec 2026).
//   GET  /api/founder/pilot-applications?status=pending|accepted|declined|joined
//   POST /api/founder/pilot-applications/:id/accept  → invite token + invite email
//   POST /api/founder/pilot-applications/:id/decline
const express = require('express');
const { PrismaClient } = require('@prisma/client');
const founderAuthenticate = require('../middleware/founderAuthenticate');
const { createApplicationStore } = require('../services/pilot/applications');
const emailService = require('../services/email');

const STATUSES = new Set(['pending', 'accepted', 'declined', 'joined']);

function inviteUrlFor(token, env = process.env) {
  const base = env.CLIENT_URL ? env.CLIENT_URL.split(',')[0].trim() : 'https://coacharjun.in';
  return `${base.replace(/\/$/, '')}/auth?tab=signup&invite=${token}`;
}

function createFounderPilotApplicationsRouter({ store, auth = founderAuthenticate, sendInvite = emailService.sendPilotInviteEmail } = {}) {
  const router = express.Router();
  let s = store;
  const getStore = () => (s ||= createApplicationStore(new PrismaClient()));

  router.get('/', auth, async (req, res) => {
    const status = STATUSES.has(req.query.status) ? req.query.status : undefined;
    try {
      res.json({ applications: await getStore().list({ status }) });
    } catch (err) {
      console.error('[founder] pilot applications list error:', err?.message);
      res.status(500).json({ error: 'Server error' });
    }
  });

  router.post('/:id/accept', auth, async (req, res) => {
    try {
      const app = await getStore().accept(req.params.id);
      if (!app) return res.status(404).json({ error: 'Not found' });
      let emailSent = false;
      let emailError = null;
      if (app.status === 'accepted' && app.inviteToken) {
        try { await sendInvite(app.email, app.name, inviteUrlFor(app.inviteToken)); emailSent = true; }
        catch (err) {
          emailError = String(err?.message || 'Unknown email error').slice(0, 300);
          console.error('[founder] invite email failed:', emailError);
        }
      }
      res.json({ application: app, emailSent, emailError, inviteUrl: app.inviteToken ? inviteUrlFor(app.inviteToken) : null });
    } catch (err) {
      console.error('[founder] pilot application accept error:', err?.message);
      res.status(500).json({ error: 'Server error' });
    }
  });

  router.post('/:id/decline', auth, async (req, res) => {
    try {
      const app = await getStore().decline(req.params.id);
      if (!app) return res.status(404).json({ error: 'Not found' });
      res.json({ application: app });
    } catch (err) {
      console.error('[founder] pilot application decline error:', err?.message);
      res.status(500).json({ error: 'Server error' });
    }
  });

  return router;
}

module.exports = createFounderPilotApplicationsRouter();
module.exports.createFounderPilotApplicationsRouter = createFounderPilotApplicationsRouter;
module.exports.inviteUrlFor = inviteUrlFor;
