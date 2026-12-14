import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPEFFZ } from './fixtures/speffz.js';
import { validateScheme } from '../js/validation.js';

test('the default Speffz scheme is valid', () => {
  assert.deepEqual(validateScheme(SPEFFZ), []);
});

test('reports a missing sticker', () => {
  const { 'UFR-corner-U': _removed, ...scheme } = SPEFFZ;
  assert.match(validateScheme(scheme).join('\n'), /Missing letter for "UFR-corner-U"/);
});

test('reports an unknown id', () => {
  const problems = validateScheme({ ...SPEFFZ, 'UFX-corner-U': 'Y' });
  assert.match(problems.join('\n'), /Unknown sticker id "UFX-corner-U"/);
});

test('reports a value that is not a single letter', () => {
  const problems = validateScheme({ ...SPEFFZ, 'UF-edge-U': '1' });
  assert.match(problems.join('\n'), /"UF-edge-U" must be a single letter/);
});

test('reports duplicate letters within one piece type', () => {
  const problems = validateScheme({ ...SPEFFZ, 'UBR-corner-U': 'A' });
  assert.match(problems.join('\n'), /Duplicate corner letter "A": UBL-corner-U, UBR-corner-U/);
});

test('allows corners and edges to share letters', () => {
  // Speffz already does this (corner A and edge A), so no duplicate is reported.
  assert.ok(!validateScheme(SPEFFZ).some((p) => p.startsWith('Duplicate')));
});
