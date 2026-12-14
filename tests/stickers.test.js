import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPEFFZ } from './fixtures/speffz.js';
import { STICKERS, LETTER_STICKERS, CORNER_POSITIONS, EDGE_POSITIONS, letterOf, describe, schemeLetters, pieceStickers } from '../js/stickers.js';

test('a cube has 54 stickers: 24 corner, 24 edge, 6 center', () => {
  assert.equal(STICKERS.length, 54);
  const count = (type) => STICKERS.filter((s) => s.type === type).length;
  assert.equal(count('corner'), 24);
  assert.equal(count('edge'), 24);
  assert.equal(count('center'), 6);
  assert.equal(LETTER_STICKERS.length, 48);
});

test('sticker ids are unique', () => {
  assert.equal(new Set(STICKERS.map((s) => s.id)).size, 54);
});

test('every corner and edge position has the right number of stickers', () => {
  for (const piece of CORNER_POSITIONS) {
    assert.equal(STICKERS.filter((s) => s.piece === piece).length, 3, piece);
  }
  for (const piece of EDGE_POSITIONS) {
    assert.equal(STICKERS.filter((s) => s.piece === piece).length, 2, piece);
  }
});

test('a sticker lies on a face its piece belongs to', () => {
  for (const s of LETTER_STICKERS) assert.ok(s.piece.includes(s.face), s.id);
});

test('letterOf reads the scheme and rejects invalid values', () => {
  const sticker = STICKERS.find((s) => s.id === 'UFR-corner-U');
  assert.equal(letterOf(sticker, SPEFFZ), 'C');
  assert.equal(letterOf(sticker, { 'UFR-corner-U': 'q' }), 'Q');  // upper-cased
  assert.equal(letterOf(sticker, { 'UFR-corner-U': 'AB' }), null);
  assert.equal(letterOf(sticker, {}), null);
});

test('describe gives a readable name', () => {
  const sticker = STICKERS.find((s) => s.id === 'UFR-corner-F');
  assert.equal(describe(sticker), 'UFR corner, F face (green)');
});

test('Speffz uses A–X', () => {
  assert.equal(schemeLetters(SPEFFZ).join(''), 'ABCDEFGHIJKLMNOPQRSTUVWX');
});

test('pieceStickers returns every sticker of the same piece', () => {
  const byId = (id) => STICKERS.find((s) => s.id === id);
  const ids = (sticker) => pieceStickers(sticker).map((s) => s.id).sort();
  assert.deepEqual(ids(byId('UFR-corner-F')), ['UFR-corner-F', 'UFR-corner-R', 'UFR-corner-U']);
  assert.deepEqual(ids(byId('FR-edge-R')), ['FR-edge-F', 'FR-edge-R']);
});
