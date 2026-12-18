const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const fs = require('node:fs');
const path = require('node:path');
const { createAccountDeletionRouter, hash } = require('../src/routes/accountDeletion');

function fakePrisma() {
  const users = [{ id: 'u1', name: 'Riya Shah', email: 'riya@x.in' }];
  let tokens = [];
  return {
    users, get tokens() { return tokens; },
    user: { findUnique: async ({ where }) => users.find(u => u.email === where.email) || null },
    accountDeletionToken: {
      deleteMany: async ({ where }) => { tokens = tokens.filter(t => t.userId !== where.userId); },
      create: async ({ data }) => { tokens.push(data); return data; },
      findUnique: async ({ where }) => tokens.find(t => t.tokenHash === where.tokenHash) || null,
    },
  };
}

async function call(router, url, body) {
  const app = express(); app.use(express.json()); app.use(router);
  const server = await new Promise((ok) => { const s = app.listen(0, '127.0.0.1', () => ok(s)); });
  try {
    const res = await fetch(`http://127.0.0.1:${server.address().port}${url}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    return { status: res.status, body: await res.json() };
  } finally { server.close(); }
}

function setup(nowRef = { t: new Date('2026-12-18T10:00:00Z') }) {
  const prisma = fakePrisma();
  const sent = []; const deleted = [];
  const router = createAccountDeletionRouter({
    prisma, now: () => nowRef.t,
    sendLink: async (email, name, url) => { sent.push({ email, name, url }); },
    deleteAccount: async (_p, userId) => { deleted.push(userId); return { deletedAt: 'now' }; },
  });
  return { prisma, sent, deleted, router, nowRef };
}

test('request: emails a one-use link for a real account, and answers the same for unknown emails', async () => {
  const s = setup();
  const r1 = await call(s.router, '/request', { email: ' RIYA@x.in ' });
  assert.deepEqual(r1.body, { ok: true });
  assert.equal(s.sent.length, 1);
  assert.match(s.sent[0].url, /\/delete-account\?token=[a-f0-9]{64}$/);
  const token = s.sent[0].url.split('token=')[1];
  assert.equal(s.prisma.tokens[0].tokenHash, hash(token), 'only the hash is stored');
  assert.notEqual(s.prisma.tokens[0].tokenHash, token);
  const r2 = await call(s.router, '/request', { email: 'nobody@x.in' });
  assert.deepEqual(r2.body, { ok: true }, 'never reveals whether an email has an account');
  assert.equal(s.sent.length, 1);
  assert.equal((await call(s.router, '/request', { email: 'nope' })).status, 400);
});

test('confirm: deletes only with a valid, unexpired link', async () => {
  const s = setup();
  await call(s.router, '/request', { email: 'riya@x.in' });
  const token = s.sent[0].url.split('token=')[1];
  assert.deepEqual((await call(s.router, '/check', { token })).body, { valid: true });
  assert.equal((await call(s.router, '/confirm', { token: 'a'.repeat(64) })).status, 404);
  assert.equal(s.deleted.length, 0);
  const ok = await call(s.router, '/confirm', { token });
  assert.equal(ok.status, 200);
  assert.deepEqual(s.deleted, ['u1']);
});

test('an expired link does nothing', async () => {
  const s = setup();
  await call(s.router, '/request', { email: 'riya@x.in' });
  const token = s.sent[0].url.split('token=')[1];
  s.nowRef.t = new Date('2026-12-19T10:00:01Z');
  assert.deepEqual((await call(s.router, '/check', { token })).body, { valid: false });
  assert.equal((await call(s.router, '/confirm', { token })).status, 404);
  assert.equal(s.deleted.length, 0);
});

test('Settings delete and the emailed link share one deletion; route is mounted and rate-limited', () => {
  const auth = fs.readFileSync(path.join(__dirname, '../src/routes/auth.js'), 'utf8');
  assert.match(auth, /deleteUserAccount\(prisma, req\.userId/);
  const idx = fs.readFileSync(path.join(__dirname, '../src/index.js'), 'utf8');
  assert.match(idx, /app\.use\('\/api\/account-deletion', createAccountDeletionRouter\(\{[\s\S]*?limiter: authLimiter/);
  const svc = fs.readFileSync(path.join(__dirname, '../src/services/account/deleteAccount.js'), 'utf8');
  assert.match(svc, /message\.deleteMany[\s\S]*chatSession\.deleteMany[\s\S]*user\.delete/);
});
