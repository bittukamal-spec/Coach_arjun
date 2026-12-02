import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const read = (p) => fs.readFileSync(path.join(__dirname, '../src', p), 'utf8');

test('Pilot tab lists applications with Accept & invite / Not now', () => {
  const pilot = read('panels/PilotPanel.jsx');
  assert.match(pilot, /<ApplicationsSection \/>/);
  const s = read('panels/ApplicationsSection.jsx');
  assert.match(s, /founderFetch\(`\/api\/founder\/pilot-applications\?status=\$\{filter\}`\)/);
  assert.match(s, /\/api\/founder\/pilot-applications\/\$\{app\.id\}\/\$\{action\}/);
  assert.match(s, /Accept & invite/);
  assert.match(s, /Not now/);
});
