import test from 'node:test';
import assert from 'node:assert/strict';
import { piLaunchArgs } from '../cli/pi-launcher.ts';

test('launches Pi with the native Takumi extension and original request', () => {
  const args = piLaunchArgs('Build a small API');
  assert.equal(args[0], '--extension');
  assert.match(args[1], /pi-extension\/index\.ts$/);
  assert.equal(args[2], 'Build a small API');
});
