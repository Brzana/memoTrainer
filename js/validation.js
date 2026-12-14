import { LETTER_STICKERS, letterOf } from './stickers.js';

/**
 * Finds the stickers that need attention in a letter scheme.
 *
 * Letters only have to be unique within one piece type: Speffz and most other
 * schemes reuse A–X for both corners and edges, and every question says which
 * type it means.
 *
 * @returns {{
 *   missing: string[],                 sticker ids with no letter
 *   invalid: string[],                 sticker ids whose value is not one letter A–Z
 *   duplicates: {type: string, letter: string, ids: string[]}[],
 *   conflictIds: Set<string>,          every id that is part of a duplicate
 * }}
 */
export function findSchemeIssues(scheme) {
  const missing = [];
  const invalid = [];
  for (const sticker of LETTER_STICKERS) {
    const value = scheme[sticker.id];
    if (value === undefined || value === '') missing.push(sticker.id);
    else if (!letterOf(sticker, scheme)) invalid.push(sticker.id);
  }

  const duplicates = [];
  for (const type of ['corner', 'edge']) {
    const idsByLetter = {};
    for (const sticker of LETTER_STICKERS) {
      const letter = sticker.type === type && letterOf(sticker, scheme);
      if (letter) (idsByLetter[letter] ||= []).push(sticker.id);
    }
    for (const [letter, ids] of Object.entries(idsByLetter)) {
      if (ids.length > 1) duplicates.push({ type, letter, ids });
    }
  }

  const conflictIds = new Set(duplicates.flatMap((d) => d.ids));
  return { missing, invalid, duplicates, conflictIds };
}

/**
 * Checks a letter scheme against the 48 corner and edge stickers.
 * Duplicate keys inside a SCHEME object literal cannot be seen here, because
 * JavaScript silently keeps the last one.
 *
 * @returns {string[]} human-readable problems; empty when the scheme is valid
 */
export function validateScheme(scheme) {
  const { missing, invalid, duplicates } = findSchemeIssues(scheme);
  const knownIds = new Set(LETTER_STICKERS.map((s) => s.id));
  const unknown = Object.keys(scheme).filter((id) => !knownIds.has(id));

  return [
    ...missing.map((id) => `Missing letter for "${id}".`),
    ...invalid.map((id) => `"${id}" must be a single letter A–Z (got ${JSON.stringify(scheme[id])}).`),
    ...unknown.map((id) => `Unknown sticker id "${id}" (typo?).`),
    ...duplicates.map((d) => `Duplicate ${d.type} letter "${d.letter}": ${d.ids.join(', ')}.`),
  ];
}
