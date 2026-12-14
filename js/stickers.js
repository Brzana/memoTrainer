/**
 * The 54 stickers of a solved 3x3x3 cube, their ids and their letters.
 *
 * Coordinates: x = R(+1)/L(-1), y = U(+1)/D(-1), z = F(+1)/B(-1).
 * Pure data and functions, no rendering: safe to import from tests.
 */
import { SCHEME } from './scheme.js';
import { COLORS } from './config.js';

/** Outward normal of each face. */
export const FACE_NORMALS = {
  U: [0, 1, 0], D: [0, -1, 0],
  F: [0, 0, 1], B: [0, 0, -1],
  R: [1, 0, 0], L: [-1, 0, 0],
};

export const CORNER_POSITIONS = ['UFR', 'UFL', 'UBR', 'UBL', 'DFR', 'DFL', 'DBR', 'DBL'];
export const EDGE_POSITIONS = ['UF', 'UR', 'UB', 'UL', 'DF', 'DR', 'DB', 'DL', 'FR', 'FL', 'BR', 'BL'];

/**
 * Names the piece at cubie position (x, y, z). Faces are listed in U/D, F/B, R/L
 * order (UFR, FR, BL, ...), the usual notation, so each piece gets one name.
 */
export function pieceAt(x, y, z) {
  const faces = [];
  if (y) faces.push(y > 0 ? 'U' : 'D');
  if (z) faces.push(z > 0 ? 'F' : 'B');
  if (x) faces.push(x > 0 ? 'R' : 'L');
  const type = { 3: 'corner', 2: 'edge', 1: 'center' }[faces.length];
  return { name: faces.join(''), type };
}

/**
 * @typedef {Object} StickerDef
 * @property {string} id       "<piece>-<type>-<face>", e.g. "UFR-corner-F"
 * @property {string} piece    e.g. "UFR"
 * @property {'corner'|'edge'|'center'} type
 * @property {string} face     U D F B R L
 * @property {number[]} position  cubie position [x, y, z]
 * @property {number[]} normal    outward normal of the sticker
 */

/** @returns {StickerDef[]} all 54 stickers */
export function createStickerDefs() {
  const defs = [];
  for (let x = -1; x <= 1; x++) {
    for (let y = -1; y <= 1; y++) {
      for (let z = -1; z <= 1; z++) {
        if (!x && !y && !z) continue;   // the hidden core
        const position = [x, y, z];
        const piece = pieceAt(x, y, z);
        for (const [face, normal] of Object.entries(FACE_NORMALS)) {
          // A cubie has a sticker on a face when it sits in that face's outer layer.
          const axis = normal.findIndex((v) => v !== 0);
          if (position[axis] !== normal[axis]) continue;
          defs.push(Object.freeze({
            id: `${piece.name}-${piece.type}-${face}`,
            piece: piece.name,
            type: piece.type,
            face,
            position,
            normal,
          }));
        }
      }
    }
  }
  return defs;
}

export const STICKERS = Object.freeze(createStickerDefs());
export const STICKER_BY_ID = Object.freeze(Object.fromEntries(STICKERS.map((s) => [s.id, s])));

/** Corner and edge stickers: the ones that carry a letter. */
export const LETTER_STICKERS = Object.freeze(STICKERS.filter((s) => s.type !== 'center'));

/** All stickers of the same piece, the given one included (3 for a corner, 2 for an edge). */
export function pieceStickers(sticker) {
  return LETTER_STICKERS.filter((s) => s.piece === sticker.piece && s.type === sticker.type);
}

/** The sticker's letter (upper case), or null if the scheme has no valid letter for it. */
export function letterOf(sticker, scheme = SCHEME) {
  const value = scheme[sticker.id];
  return typeof value === 'string' && /^[A-Za-z]$/.test(value) ? value.toUpperCase() : null;
}

/** Human-readable name, e.g. "UFR corner, F face (green)". */
export function describe(sticker) {
  return `${sticker.piece} ${sticker.type}, ${sticker.face} face (${COLORS[sticker.face].name})`;
}

/** Every distinct letter used by the scheme, sorted. */
export function schemeLetters(scheme = SCHEME) {
  const letters = LETTER_STICKERS.map((s) => letterOf(s, scheme)).filter(Boolean);
  return [...new Set(letters)].sort();
}
