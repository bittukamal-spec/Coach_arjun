// Founder, Nov 2026: American spelling everywhere athletes read (no British
// "practise", "colour", "personalise"…). Object keys and stored ids such as
// the path step key `practise` are code, not copy, and are not checked here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { translations } from '../src/i18n/translations.js';

const BRITISH = /\b(practis(e|ed|es|ing)|colours?|coloured|personalis(e|ed|es|ing|ation)|behaviour(s|al)?|centred?|centres|visualis(e|ed|ing|ation)|(un)?recognis(e|ed|es|ing)|organis(e|ed|ing|ation)|favourites?|grey|metres?|cancell(ed|ing)|travelling|summaris(e|ed|ing)|prioritis(e|ed|ing)|analys(e|ed|ing)|defence|counsell(or|ing)|maths|learnt|whilst|amongst|programme|honour|humour|neighbour|apologis(e|ed))\b/i;

function strings(value, out = []) {
  if (typeof value === 'string') out.push(value);
  else if (typeof value === 'function') { try { strings(value('X', 'Y', 'Z'), out); } catch { /* needs real args */ } }
  else if (Array.isArray(value)) value.forEach(v => strings(v, out));
  else if (value && typeof value === 'object') Object.values(value).forEach(v => strings(v, out));
  return out;
}

test('English copy uses American spelling', () => {
  const hits = strings(translations.en).filter(s => BRITISH.test(s));
  assert.deepEqual(hits, []);
});

test('the paid plan is called Pro, never Premium, in English copy (founder, Dec 2026)', () => {
  const hits = strings(translations.en).filter(s => /\bPremium\b/.test(s));
  assert.deepEqual(hits, []);
});
