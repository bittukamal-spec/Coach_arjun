require('dotenv').config();
const express = require('express');
const cors = require('cors');

const authRoutes        = require('./routes/auth');
const chatRoutes        = require('./routes/chat');
const progressRoutes    = require('./routes/progress');
const achievementRoutes = require('./routes/achievements');
const ritualRoutes      = require('./routes/ritual');
const debriefRoutes     = require('./routes/debrief');
const gamesRoutes       = require('./routes/games');
const profileIntroRoutes = require('./routes/profileIntro');
const sessionsRoutes    = require('./routes/sessions');

const app = express();
const PORT = process.env.PORT || 5000;

// Railway terminates TLS at a proxy — needed for correct client IPs (rate limiting)
app.set('trust proxy', 1);

// Webhook must receive the raw Buffer for HMAC signature verification.
// Register path-specific raw-body middleware BEFORE the global express.json()
// so the stream is not pre-consumed on this path.
app.use('/api/payments/webhook', express.raw({ type: 'application/json' }));

app.use(express.json());

// CORS allowlist — production custom domains are always allowed; CLIENT_URL
// (comma-separated) adds any extra origins (Vercel preview URLs, the founder
// dashboard, local dev) on top, without replacing these.
const PRODUCTION_ORIGINS = [
  'https://coacharjun.in',
  'https://www.coacharjun.in',
];

const envOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map(o => o.trim().replace(/\/$/, ''))
  .filter(Boolean);

// Founder Dashboard origin(s) — a separate env var so this internal tool's
// origin never has to be stuffed into the athlete app's CLIENT_URL. Same
// comma-separated parsing convention as CLIENT_URL above. Unset/empty adds
// nothing — no origin is allowed by default, so this never widens CORS on
// its own. Expected production value: https://coach-arjun.vercel.app
const founderOrigins = (process.env.FOUNDER_DASHBOARD_URL || '')
  .split(',')
  .map(o => o.trim().replace(/\/$/, ''))
  .filter(Boolean);

const allowedOrigins = Array.from(new Set([...PRODUCTION_ORIGINS, ...envOrigins, ...founderOrigins]));

// Vercel preview deployments get a generated origin per build, so they can't
// be listed as exact strings. This regex is pinned to the Arjun project's
// preview naming scheme AND the trusted Vercel team slug, so it can't match
// unrelated or look-alike projects under other teams.
const ARJUN_VERCEL_PREVIEW_ORIGIN =
  /^https:\/\/ai-mental-coach-wvcw-[a-z0-9-]+-bittukamal-specs-projects\.vercel\.app$/;

const corsOptions = {
  origin: [...allowedOrigins, ARJUN_VERCEL_PREVIEW_ORIGIN],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions)); // explicit preflight handler for every route

// Routes
app.use('/api/auth',         authRoutes);
app.use('/api/chat',         chatRoutes);
app.use('/api/progress',     progressRoutes);
app.use('/api/achievements', achievementRoutes);
app.use('/api/ritual',       ritualRoutes);
app.use('/api/routines',     require('./routes/routines'));
app.use('/api/debrief',      debriefRoutes);
app.use('/api/games',         gamesRoutes);
app.use('/api/profile-intro', profileIntroRoutes);
app.use('/api/sessions',        sessionsRoutes);
app.use('/api/user',            require('./routes/userData'));
app.use('/api/streaks',         require('./routes/streaks'));
app.use('/api/payments',        require('./routes/payments'));
app.use('/api/mind-journal',    require('./routes/mindJournal'));
app.use('/api/onboarding',      require('./routes/onboarding'));
app.use('/api/profile',         require('./routes/profile'));
app.use('/api/weekly-reports',  require('./routes/weeklyReports'));
app.use('/api/self-talk',       require('./routes/selfTalk'));
app.use('/api/body-reset',      require('./routes/bodyReset'));
app.use('/api/skills',          require('./routes/skills'));
app.use('/api/plan',            require('./routes/plan'));
app.use('/api/mental-rep',      require('./routes/mentalRep'));
app.use('/api/playbook',        require('./routes/playbook'));
app.use('/api/path',            require('./routes/path'));
app.use('/api/mind-challenge',  require('./routes/mindChallenge'));
app.use('/api/prescriptions',   require('./routes/prescriptions'));
app.use('/api/coach-welcome',   require('./routes/coachWelcome')());
app.use('/api/pilot',           require('./routes/pilot'));
{
  // Public "delete my account" page (Google Play requirement, Dec 2026).
  const { PrismaClient } = require('@prisma/client');
  const { createAccountDeletionRouter } = require('./routes/accountDeletion');
  const { deleteUserAccount } = require('./services/account/deleteAccount');
  const { sendAccountDeletionLinkEmail } = require('./services/email');
  const { authLimiter } = require('./middleware/rateLimits');
  app.use('/api/account-deletion', createAccountDeletionRouter({
    prisma: new PrismaClient(), sendLink: sendAccountDeletionLinkEmail, deleteAccount: deleteUserAccount, limiter: authLimiter,
  }));
}
app.use('/api/founder',         require('./routes/founder'));
app.use('/api/founder/auth',            require('./routes/founderAuth'));
app.use('/api/founder/safety-events',   require('./routes/founderSafetyEvents'));
app.use('/api/founder/pilot-overview',  require('./routes/founderPilotOverview'));
app.use('/api/founder/pilot-access',    require('./routes/founderPilotAccess'));
app.use('/api/founder/pilot-applications', require('./routes/founderPilotApplications'));
app.use('/api/founder/pilot-communications', require('./routes/founderPilotCommunications'));
app.use('/api/founder/email',           require('./routes/founderEmail'));
app.use('/api/pilot-communications',    require('./routes/pilotCommunications'));
app.use('/api/push-notifications',      require('./routes/pushNotifications'));
app.use('/api/founder/push-test',       require('./routes/founderPushTest'));
app.use('/api/activity',        require('./routes/activity'));
app.use('/api/safety',          require('./routes/safety'));
app.use('/api/contact',         require('./routes/contact'));

// Health check — useful to confirm the server is running
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', app: 'Arjun API', version: '1.0.0' });
});

// Only start listening when this file is run directly (production entry
// point / `npm start`) — not when imported, so tests can load `app` without
// booting a real server.
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`\n🧠 Arjun server running → http://localhost:${PORT}\n`);
  });

  // Push Notifications v1 — the one shared scheduler sweep, wired once
  // here so it runs exactly once per server process (not on every test
  // import of `app`). See services/pushScheduler.js for the sweep itself.
  require('./services/pushScheduler').startPushScheduler();
}

module.exports = app;
