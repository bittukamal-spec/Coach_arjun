import test from 'node:test';
import assert from 'node:assert/strict';
import { detectInstallPlatform } from '../src/utils/installPlatform.js';

test('install pop-up picks the right steps for each phone', () => {
  assert.equal(detectInstallPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari', 5), 'ios');
  assert.equal(detectInstallPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari', 5), 'ios'); // iPad
  assert.equal(detectInstallPlatform('Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/120', 5), 'android');
  assert.equal(detectInstallPlatform('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120', 0), 'desktop');
});
