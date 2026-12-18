import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('Coach asks for Arjun\'s welcome only when the chat is empty, then shows it', () => {
  const c = read('src/pages/ChatPage.jsx');
  assert.match(c, /apiFetch\('\/api\/coach-welcome'/);
  assert.match(c, /if \(count === 0\) await claimWelcome\(mainSession\.id\)/);
  assert.match(c, /const id = await createSession\('general', 'main'\);\s*await claimWelcome\(id\);/);
  assert.match(c, /if \(data\.claimed\) await fetchSessionMessages\(sessionId\)/);
});

test('the welcome\'s Mind Challenge tap card opens a real route', () => {
  assert.match(read('src/utils/parseArjunMessage.js'), /'mind-challenge': \{[\s\S]*?route: '\/mind-challenge'/);
  assert.match(read('src/constants/activeTools.js'), /'\/mind-challenge'/);
});
