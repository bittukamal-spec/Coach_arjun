import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const src = fs.readFileSync(new URL('../src/components/coach/ChatEmptyPrompts.jsx', import.meta.url), 'utf8');

test('Coach empty chat: the three tap buttons stay put; only the Try line rotates, slowly', () => {
  assert.match(src, /EXAMPLE_ROTATE_MS = 6000/);
  assert.match(src, /const fixed = \[1, 2, 3\]/);
  assert.doesNotMatch(src, /examples\[\(i \+/); // buttons no longer depend on the rotating index
  assert.match(src, /prefers-reduced-motion: reduce/);
});
