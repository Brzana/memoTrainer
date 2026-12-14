/** Which stickers can be asked: buffers, piece filter and weighting. */
import { LETTER_STICKERS, letterOf } from './stickers.js';

/**
 * True if the sticker belongs to a buffer piece. The buffer is a whole piece
 * position, so a corner buffer removes 3 stickers and an edge buffer removes 2.
 * @param {{corner: string, edge: string}} buffers  piece names or 'none'
 */
export function isExcluded(sticker, buffers) {
  return (sticker.type === 'corner' && sticker.piece === buffers.corner) ||
         (sticker.type === 'edge' && sticker.piece === buffers.edge);
}

/**
 * Stickers that may be asked with the given piece filter and buffers.
 * Stickers without a valid letter in the scheme are left out too.
 * @param {'all'|'corner'|'edge'} pieceFilter
 */
export function buildPool(pieceFilter, buffers, scheme) {
  return LETTER_STICKERS.filter((s) =>
    (pieceFilter === 'all' || pieceFilter === s.type) &&
    !isExcluded(s, buffers) &&
    letterOf(s, scheme));
}

/** Explains why the pool is empty, for the message shown instead of starting. */
export function emptyPoolReason(pieceFilter) {
  const what = { all: 'stickers', corner: 'corner stickers', edge: 'edge stickers' }[pieceFilter];
  return `No ${what} are left after removing the buffers and any letters that failed validation. ` +
         'Change the piece filter or buffers.';
}

/**
 * Weight for "ask weak stickers more often": unseen stickers get 2,
 * then more weight for lower accuracy and slower answers.
 */
export function weaknessWeight(stickerStats) {
  if (!stickerStats || !stickerStats.attempts) return 2;
  const accuracy = stickerStats.correct / stickerStats.attempts;
  const avgSeconds = stickerStats.totalMs / stickerStats.attempts / 1000;
  return 1 + 4 * (1 - accuracy) + Math.min(2, avgSeconds / 2);
}

/** Picks one item at random, each with probability proportional to its weight. */
export function pickWeighted(items, weightOf, random = Math.random) {
  if (!items.length) return null;
  const weights = items.map(weightOf);
  let r = random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

/**
 * A shuffled copy of items (Fisher–Yates). Used for recap mode: the deck is
 * shuffled once, then questions are popped off it until it is empty.
 */
export function shuffled(items, random = Math.random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
