const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const { cleanApplication, inviteOnly, createApplicationStore } = require('../src/services/pilot/applications');
const { createPilotRouter } = require('../src/routes/pilot');
const { createFounderPilotApplicationsRouter, inviteUrlFor } = require('../src/routes/founderPilotApplications');

function fakeClient() {
  const rows = [];
  let n = 0;
  const pick = (where) => rows.find((r) => Object.entries(where).every(([k, v]) => r[k] === v)) || null;
  return {
    rows,
    pilotApplication: {
      findUnique: async ({ where }) => pick(where),
      create: async ({ data }) => { const r = { id: `a${++n}`, status: 'pending', inviteToken: null, createdAt: new Date(), ...data }; rows.push(r); return r; },
      findMany: async ({ where }) => rows.filter((r) => !where.status || r.status === where.status),
      update: async ({ where, data }) => { const r = pick(where); Object.assign(r, data); return r; },
    },
  };
}

async function call(router, method, url, body) {
  const app = express();
  app.use(express.json());
  app.use(router);
  const server = await new Promise((ok) => { const s = app.listen(0, '127.0.0.1', () => ok(s)); });
  try {
    const res = await fetch(`http://127.0.0.1:${server.address().port}${url}`, {
      method, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined,
    });
    return { status: res.status, body: await res.json() };
  } finally { server.close(); }
}

const noLimit = (req, res, next) => next();
const noAuth = (req, res, next) => next();

test('cleanApplication: short form — name, email, age, sport', () => {
  assert.deepEqual(cleanApplication({ name: ' Riya  S ', email: 'RIYA@x.in ', age: '16', sport: 'Cricket' }).value,
    { name: 'Riya S', email: 'riya@x.in', age: 16, sport: 'Cricket' });
  assert.equal(cleanApplication({ name: 'A', email: 'a@b.co', age: 12, sport: 'x' }).code, 'AGE_BLOCKED');
  assert.ok(cleanApplication({ name: 'A', email: 'nope', age: 15, sport: 'x' }).error);
  assert.ok(cleanApplication({ name: 'A', email: 'a@b.co', age: 15, sport: '' }).error);
});

test('inviteOnly is on unless PILOT_INVITE_ONLY=off', () => {
  assert.equal(inviteOnly({}), true);
  assert.equal(inviteOnly({ PILOT_INVITE_ONLY: 'off' }), false);
});

test('apply → accept → invite lookup → joined', async () => {
  const client = fakeClient();
  const store = createApplicationStore(client);
  const pilot = createPilotRouter({ store, limiter: noLimit });
  let r = await call(pilot, 'POST', '/apply', { name: 'Riya', email: 'riya@x.in', age: 16, sport: 'Cricket' });
  assert.deepEqual(r.body, { ok: true });
  r = await call(pilot, 'POST', '/apply', { name: 'Riya', email: 'RIYA@x.in', age: 16, sport: 'Cricket' });
  assert.deepEqual(r.body, { ok: true });
  assert.equal(client.rows.length, 1, 'same email applies once');
  r = await call(pilot, 'POST', '/apply', { name: 'Kid', email: 'k@x.in', age: 11, sport: 'Chess' });
  assert.equal(r.status, 403);

  const sent = [];
  const founder = createFounderPilotApplicationsRouter({ store, auth: noAuth, sendInvite: async (...a) => { sent.push(a); } });
  r = await call(founder, 'GET', '/?status=pending');
  assert.equal(r.body.applications.length, 1);
  r = await call(pilot, 'GET', '/invite/nothing');
  assert.equal(r.status, 404, 'pending application has no invite');
  r = await call(founder, 'POST', '/a1/accept');
  assert.equal(r.body.emailSent, true);
  const token = client.rows[0].inviteToken;
  assert.match(sent[0][2], new RegExp(`invite=${token}$`));
  r = await call(pilot, 'GET', `/invite/${token}`);
  assert.deepEqual(r.body, { name: 'Riya', email: 'riya@x.in' });

  await store.markJoined('a1');
  r = await call(pilot, 'GET', `/invite/${token}`);
  assert.equal(r.status, 404, 'an invite works once');
});

test('decline keeps the application but gives no invite', async () => {
  const client = fakeClient();
  const store = createApplicationStore(client);
  await store.apply({ name: 'A', email: 'a@b.co', age: 20, sport: 'Hockey' });
  const founder = createFounderPilotApplicationsRouter({ store, auth: noAuth, sendInvite: async () => {} });
  const r = await call(founder, 'POST', '/a1/decline');
  assert.equal(r.body.application.status, 'declined');
  assert.equal(client.rows[0].inviteToken, null);
});

test('inviteUrlFor uses the first CLIENT_URL', () => {
  assert.equal(inviteUrlFor('t1', { CLIENT_URL: 'https://coacharjun.in/, https://x.vercel.app' }), 'https://coacharjun.in/auth?tab=signup&invite=t1');
});

test('register needs a matching invite while invite-only, then grants pilot access', () => {
  const src = fs.readFileSync(path.join(__dirname, '../src/routes/auth.js'), 'utf8');
  assert.match(src, /if \(inviteOnly\(\)\)/);
  assert.match(src, /INVITE_REQUIRED/);
  assert.match(src, /invite\.email !== email\.toLowerCase\(\)\.trim\(\)/);
  assert.match(src, /markJoined\(invite\.id\)/);
  assert.match(src, /grantPilotAccess\(prisma, user\.id\)/);
});

test('routes are mounted, founder one behind founder auth', () => {
  const idx = fs.readFileSync(path.join(__dirname, '../src/index.js'), 'utf8');
  assert.match(idx, /'\/api\/pilot',\s+require\('\.\/routes\/pilot'\)/);
  assert.match(idx, /'\/api\/founder\/pilot-applications', require\('\.\/routes\/founderPilotApplications'\)/);
  const f = fs.readFileSync(path.join(__dirname, '../src/routes/founderPilotApplications.js'), 'utf8');
  assert.match(f, /founderAuthenticate/);
});

test('a refused invite email is reported to the founder, with the link', async () => {
  const client = fakeClient();
  const store = createApplicationStore(client);
  await store.apply({ name: 'A', email: 'a@b.co', age: 20, sport: 'Hockey' });
  const founder = createFounderPilotApplicationsRouter({ store, auth: noAuth, sendInvite: async () => { throw new Error('domain is not verified'); } });
  const r = await call(founder, 'POST', '/a1/accept');
  assert.equal(r.body.emailSent, false);
  assert.equal(r.body.emailError, 'domain is not verified');
  assert.match(r.body.inviteUrl, /invite=/);
});

test('sendPilotInviteEmail throws when Resend answers with an error', () => {
  const src = fs.readFileSync(path.join(__dirname, '../src/services/email.js'), 'utf8');
  const fn = src.slice(src.indexOf('async function sendPilotInviteEmail'));
  assert.match(fn, /if \(result\?\.error\) \{\s*throw new Error/);
});

test('invite email reads like a personal note: name in subject, no "free", plain-text copy', () => {
  const src = fs.readFileSync(path.join(__dirname, '../src/services/email.js'), 'utf8');
  const fn = src.slice(src.indexOf('async function sendPilotInviteEmail'), src.indexOf('module.exports'));
  assert.match(fn, /`\$\{firstName\}, your Arjun invite is ready`/);
  assert.match(fn, /\n\s+text,\n/);
  assert.doesNotMatch(fn, /subject:.*free/i);
});
