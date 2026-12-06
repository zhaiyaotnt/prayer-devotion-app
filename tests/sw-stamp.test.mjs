import test from 'node:test';
import assert from 'node:assert/strict';
import { stampSw } from '../scripts/stamp-sw.mjs';

const sample = 'const CACHE = `${CACHE_PREFIX}v18`;';

test('stamps the cache version token after CACHE_PREFIX', () => {
  const stamped = stampSw(sample, 'git-abc1234');
  assert.equal(stamped, 'const CACHE = `${CACHE_PREFIX}git-abc1234`;');
  assert.notEqual(stamped, sample);
});

test('throws when the version token is missing', () => {
  assert.throws(() => stampSw('const CACHE = `other`;', 'git-abc1234'), /cache version token/);
});
