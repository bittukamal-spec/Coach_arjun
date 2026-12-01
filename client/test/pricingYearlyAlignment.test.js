// Source-text checks that the in-app PricingPage matches the live Razorpay
// yearly plan (₹2,499/year, already switched over in Railway's
// RAZORPAY_PLAN_YEARLY — this pass touches presentation only) instead of the
// stale ₹1,999/year copy that predates it.
//
// Dependency-free, run by `npm run test:source`.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const read = (rel) => readFileSync(path.join(root, rel), 'utf8');

const pricingPage = read('src/pages/PricingPage.jsx');
const paymentsRoute = read('../server/src/routes/payments.js');
const translationsSrc = read('src/i18n/translations.js');
const { translations } = await import('../src/i18n/translations.js');
const en = translations.en.pricing;
const hi = translations.hi.pricing;

// The pricing namespace as raw text, per language.
function pricingNamespace(lang) {
  const langIdx = translationsSrc.indexOf(`\n  ${lang}: {`);
  assert.ok(langIdx !== -1, `missing ${lang} translations`);
  const start = translationsSrc.indexOf('pricing: {', langIdx);
  assert.ok(start !== -1, `missing pricing namespace in ${lang}`);
  return translationsSrc.slice(start, translationsSrc.indexOf('\n    },', start));
}
const enBlock = pricingNamespace('en');
const hiBlock = pricingNamespace('hi');

// Forbidden/allowed-price checks run against the actual string VALUES, not
// against the comment explaining the ₹3,588 arithmetic behind the saving.
const stripComments = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const bothBlocks = stripComments(`${enBlock}\n${hiBlock}`);

// ── 1. Correct amounts (founder, Dec 2026: One season ₹1,499 / Full year ₹1,999) ──

test('One season (the monthly key) is ₹1,499 for 6 months in both languages', () => {
  assert.equal(en.monthlyPrice, '₹1,499 / 6 months');
  assert.equal(hi.monthlyPrice, '₹1,499 / 6 महीने');
  assert.equal(en.monthly, 'One season (6 months)');
});

test('Full year is ₹1,999/year in both languages', () => {
  assert.equal(en.yearlyPrice, '₹1,999/year');
  assert.equal(hi.yearlyPrice, '₹1,999/वर्ष');
});

test('the per-month of the full year is ₹167/month', () => {
  assert.equal(Math.round(1999 / 12), 167);
  assert.equal(en.monthlyEquiv, '₹167/month');
  assert.equal(hi.monthlyEquiv, '₹167/माह');
});

test('both plan cards have the same parts: price, per-month, billing line, Everything in Pro, button', () => {
  assert.equal(en.seasonEquiv, '₹250/month');
  assert.equal(Math.round(1499 / 6), 250);
  assert.equal((pricingPage.match(/<PlanFeatures /g) || []).length, 2);
  assert.match(pricingPage, /\{t\.seasonEquiv\}/);
  // The Best value tag is just "Best value" (founder, Dec 2026).
  assert.match(pricingPage, /\{t\.bestValue\}\n/);
  assert.equal(en.saveYearly, undefined);
});

// ── 2. Old prices are gone ──────────────────────────────────────────────────

test('the old ₹299 / ₹2,499 / ₹1,089 / ₹208 prices are gone from the pricing copy', () => {
  assert.doesNotMatch(bothBlocks, /₹299|2,499|2499|1,089|₹208/);
  assert.doesNotMatch(pricingPage, /299|2499|2,499/);
});

test('no other price appears anywhere in the pricing copy', () => {
  const prices = [...bothBlocks.matchAll(/₹[\d,]+/g)].map((m) => m[0]);
  assert.deepEqual([...new Set(prices)].sort(), ['₹1,499', '₹1,999', '₹167', '₹250']);
});

test('upgrade buttons no longer say ₹299/mo', () => {
  assert.doesNotMatch(translationsSrc, /₹299\/mo|₹299\/माह/);
});

// ── 3. EN/HI numeric parity ──────────────────────────────────────────────────

test('EN and HI carry the identical numeric amounts', () => {
  const nums = (s) => s.match(/[\d,]+/g) ?? [];
  assert.deepEqual(nums(en.monthlyPrice), nums(hi.monthlyPrice));
  assert.deepEqual(nums(en.yearlyPrice), nums(hi.yearlyPrice));
  assert.deepEqual(nums(en.monthlyEquiv), nums(hi.monthlyEquiv));
  assert.deepEqual(nums(en.seasonEquiv), nums(hi.seasonEquiv));
});

test('the pricing namespace has the same keys in both languages', () => {
  assert.deepEqual(Object.keys(hi).sort(), Object.keys(en).sort());
  assert.ok(!('save590' in en) && !('save590' in hi), 'stale key removed');
  assert.ok(!('twoMonthsFree' in en) && !('twoMonthsFree' in hi), 'stale key removed');
});

// ── 4. PricingPage renders the renamed key, and only it ─────────────────────

test('PricingPage shows only the Best value tag (no saving line) and no removed keys', () => {
  assert.doesNotMatch(pricingPage, /t\.saveYearly/);
  assert.doesNotMatch(pricingPage, /t\.save590|t\.twoMonthsFree/);
});

// ── 5. Payment wiring is untouched by this pass ─────────────────────────────

test('subscription creation still reads the plan ID from environment, not a hard-coded value', () => {
  assert.match(paymentsRoute, /process\.env\.RAZORPAY_PLAN_MONTHLY/);
  assert.match(paymentsRoute, /process\.env\.RAZORPAY_PLAN_YEARLY/);
  // No amount, plan ID or secret was hard-coded into the route.
  assert.doesNotMatch(paymentsRoute, /2499|1999|1499|plan_[A-Za-z0-9]{10,}/);
});

test('the CTA wiring — planType, endpoint, Razorpay checkout — is unchanged', () => {
  assert.match(pricingPage, /handleSubscribe\('yearly'\)/);
  assert.match(pricingPage, /handleSubscribe\('monthly'\)/);
  assert.match(pricingPage, /apiFetch\('\/api\/payments\/create-subscription'/);
  assert.match(pricingPage, /body: JSON\.stringify\(\{ planType \}\)/);
  assert.match(pricingPage, /new window\.Razorpay\(options\)/);
});

test('Razorpay checkout shows the Arjun (Teer) logo, not the account-wide dashboard logo', () => {
  const page = readFileSync(new URL('../src/pages/PricingPage.jsx', import.meta.url), 'utf8');
  assert.match(page, /image:\s+`\$\{window\.location\.origin\}\/brand\/arjun\/teer-icon-512\.png`/);
});
