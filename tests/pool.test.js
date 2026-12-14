import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPEFFZ } from './fixtures/speffz.js';
import { buildPool, isExcluded, pickWeighted, weaknessWeight, shuffled } from '../js/pool.js';

const NO_BUFFERS = { corner: 'none', edge: 'none' };

test('with no buffers every corner and edge sticker is in the pool', () => {
  assert.equal(buildPool('all', NO_BUFFERS, SPEFFZ).length, 48);
  assert.equal(buildPool('corner', NO_BUFFERS, SPEFFZ).length, 24);
  assert.equal(buildPool('edge', NO_BUFFERS, SPEFFZ).length, 24);
});

test('a corner buffer removes its 3 stickers and an edge buffer its 2', () => {
  const buffers = { corner: 'UFR', edge: 'UF' };
  const pool = buildPool('all', buffers, SPEFFZ);
  assert.equal(pool.length, 43);
  assert.ok(pool.every((s) => !isExcluded(s, buffers)));
  assert.ok(!pool.some((s) => s.piece === 'UFR' && s.type === 'corner'));
  assert.ok(!pool.some((s) => s.piece === 'UF' && s.type === 'edge'));
});

test('a buffer only affects its own piece type', () => {
  const pool = buildPool('corner', { corner: 'none', edge: 'UF' }, SPEFFZ);
  assert.equal(pool.length, 24);
});

test('stickers with an invalid letter are left out', () => {
  const scheme = { ...SPEFFZ, 'UBL-corner-U': '' };
  assert.equal(buildPool('corner', NO_BUFFERS, scheme).length, 23);
});

test('weaker stickers get more weight', () => {
  const unseen = weaknessWeight(undefined);
  const perfectFast = weaknessWeight({ attempts: 10, correct: 10, totalMs: 5000 });
  const poorSlow = weaknessWeight({ attempts: 10, correct: 2, totalMs: 60000 });
  assert.ok(perfectFast < unseen);
  assert.ok(unseen < poorSlow);
});

test('pickWeighted respects weights', () => {
  assert.equal(pickWeighted([], () => 1), null);
  assert.equal(pickWeighted(['a', 'b'], (x) => (x === 'b' ? 1 : 0), () => 0.5), 'b');
  assert.equal(pickWeighted(['a', 'b'], () => 1, () => 0.1), 'a');
  assert.equal(pickWeighted(['a', 'b'], () => 1, () => 0.9), 'b');
});

test('shuffled returns every item once and leaves the input alone', () => {
  const items = ['a', 'b', 'c', 'd', 'e', 'f'];
  const result = shuffled(items);
  assert.deepEqual([...result].sort(), items);
  assert.deepEqual(items, ['a', 'b', 'c', 'd', 'e', 'f']);
  assert.deepEqual(shuffled([]), []);
});
