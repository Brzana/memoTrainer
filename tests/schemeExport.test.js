import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPEFFZ } from './fixtures/speffz.js';
import { SCHEME_LAYOUT, schemeToSource } from '../js/schemeExport.js';
import { LETTER_STICKERS } from '../js/stickers.js';

/** Evaluates the generated `export const SCHEME = {...};` text back into an object. */
function evaluate(source) {
  return new Function(source.replace('export const SCHEME =', 'return'))();
}

test('the layout lists every corner and edge sticker exactly once', () => {
  const ids = Object.entries(SCHEME_LAYOUT).flatMap(([type, faces]) =>
    Object.entries(faces).flatMap(([face, pieces]) => pieces.map((p) => `${p}-${type}-${face}`)));
  assert.equal(ids.length, 48);
  assert.deepEqual(new Set(ids), new Set(LETTER_STICKERS.map((s) => s.id)));
});

test('exported source evaluates back to the same scheme', () => {
  assert.deepEqual(evaluate(schemeToSource(SPEFFZ)), SPEFFZ);
});

test('letters are upper-cased and missing ones exported as empty strings', () => {
  const { 'UFR-corner-U': _removed, ...scheme } = { ...SPEFFZ, 'UB-edge-U': 'z' };
  const result = evaluate(schemeToSource(scheme));
  assert.equal(result['UB-edge-U'], 'Z');
  assert.equal(result['UFR-corner-U'], '');
});
