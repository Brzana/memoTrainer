import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPEFFZ } from './fixtures/speffz.js';
import { findSchemeIssues } from '../js/validation.js';

test('a valid scheme has no issues', () => {
  const issues = findSchemeIssues(SPEFFZ);
  assert.deepEqual(issues.missing, []);
  assert.deepEqual(issues.invalid, []);
  assert.deepEqual(issues.duplicates, []);
  assert.equal(issues.conflictIds.size, 0);
});

test('every sticker sharing a letter is marked as a conflict', () => {
  const issues = findSchemeIssues({ ...SPEFFZ, 'UBR-corner-U': 'A', 'UFR-corner-U': 'A' });
  assert.deepEqual(issues.duplicates, [
    { type: 'corner', letter: 'A', ids: ['UBL-corner-U', 'UBR-corner-U', 'UFR-corner-U'] },
  ]);
  assert.deepEqual([...issues.conflictIds].sort(), ['UBL-corner-U', 'UBR-corner-U', 'UFR-corner-U']);
});

test('the same letter on a corner and an edge is not a conflict', () => {
  // Speffz has corner A and edge A already.
  assert.equal(findSchemeIssues(SPEFFZ).conflictIds.size, 0);
});

test('a removed or empty letter counts as missing, a bad value as invalid', () => {
  const { 'UFR-corner-U': _removed, ...scheme } = SPEFFZ;
  const issues = findSchemeIssues({ ...scheme, 'UF-edge-U': '', 'UB-edge-U': '7' });
  assert.deepEqual(issues.missing.sort(), ['UF-edge-U', 'UFR-corner-U']);
  assert.deepEqual(issues.invalid, ['UB-edge-U']);
});
