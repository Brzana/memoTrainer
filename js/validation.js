import { LETTER_STICKERS, letterOf } from './stickers.js';

/**
 * Checks a letter scheme against the 48 corner and edge stickers.
 *
 * Letters only have to be unique within one piece type: Speffz and most other
 * schemes reuse A–X for both corners and edges, and every question says which
 * type it means. Duplicate keys inside the SCHEME object literal cannot be seen
 * here, because JavaScript silently keeps the last one.
 *
 * @returns {string[]} human-readable problems; empty when the scheme is valid
 */
export function validateScheme(scheme) {
  const problems = [];
  const knownIds = new Set(LETTER_STICKERS.map((s) => s.id));

  for (const sticker of LETTER_STICKERS) {
    const value = scheme[sticker.id];
    if (value === undefined) {
      problems.push(`Missing letter for "${sticker.id}".`);
    } else if (!letterOf(sticker, scheme)) {
      problems.push(`"${sticker.id}" must be a single letter A–Z (got ${JSON.stringify(value)}).`);
    }
  }

  for (const id of Object.keys(scheme)) {
    if (!knownIds.has(id)) problems.push(`Unknown sticker id "${id}" (typo?).`);
  }

  for (const type of ['corner', 'edge']) {
    const idsByLetter = {};
    for (const sticker of LETTER_STICKERS) {
      const letter = sticker.type === type && letterOf(sticker, scheme);
      if (letter) (idsByLetter[letter] ||= []).push(sticker.id);
    }
    for (const [letter, ids] of Object.entries(idsByLetter)) {
      if (ids.length > 1) problems.push(`Duplicate ${type} letter "${letter}": ${ids.join(', ')}.`);
    }
  }

  return problems;
}
