/**
 * Statistics model. All functions are pure apart from mutating the objects
 * they are given; saving is done by the caller (see storage.js).
 *
 * stats = {
 *   stickers: { [stickerId]: { attempts, correct, totalMs } },
 *   sessions: [ SessionSummary, ... ]   // oldest first
 * }
 */
import { STICKER_BY_ID } from './stickers.js';
import { isExcluded } from './pool.js';
import { SESSION_HISTORY_LIMIT } from './config.js';

export function emptyStats() {
  return { stickers: {}, sessions: [] };
}

/**
 * A running session. Its settings are frozen when it starts.
 * In recap mode, deck holds the sticker ids still to be asked (popped from
 * the end) and the session length is the size of the deck.
 * @param {string[]} [deck]  shuffled sticker ids, required for recap mode
 */
export function newSession(settings, buffers, deck = []) {
  const isRecap = settings.mode === 'recap';
  return {
    mode: isRecap ? 'recap' : 'practice',
    deck: isRecap ? [...deck] : null,
    missed: [],                                    // sticker ids answered wrong
    questionType: settings.questionType,
    pieceFilter: settings.pieceFilter,
    length: isRecap ? deck.length : Number(settings.sessionLength) || 0,   // 0 = unlimited
    cornerBuffer: buffers.corner,
    edgeBuffer: buffers.edge,
    startedAt: Date.now(),
    answered: 0,
    correct: 0,
    totalMs: 0,
  };
}

export function isSessionComplete(session) {
  return session.length > 0 && session.answered >= session.length;
}

/** Records one answer in both the per-sticker stats and the running session. */
export function recordAnswer(stats, session, stickerId, isCorrect, ms) {
  const entry = (stats.stickers[stickerId] ||= { attempts: 0, correct: 0, totalMs: 0 });
  entry.attempts++;
  entry.totalMs += ms;
  if (isCorrect) entry.correct++;

  session.answered++;
  session.totalMs += ms;
  if (isCorrect) session.correct++;
  else session.missed?.push(stickerId);
}

/** Adds a finished session to the history (only if something was answered). */
export function archiveSession(stats, session) {
  if (!session.answered) return;
  const { mode, questionType, pieceFilter, cornerBuffer, edgeBuffer, startedAt, answered, correct, totalMs } = session;
  stats.sessions.push({ mode, questionType, pieceFilter, cornerBuffer, edgeBuffer, startedAt, answered, correct, totalMs });
  if (stats.sessions.length > SESSION_HISTORY_LIMIT) {
    stats.sessions.splice(0, stats.sessions.length - SESSION_HISTORY_LIMIT);
  }
}

/**
 * The weakest stickers, ignoring buffers (even if they have old stats).
 * @param {'accuracy'|'time'} sortBy
 * @returns {{sticker, attempts, accuracy, avgMs}[]}
 */
export function weakestStickers(stats, buffers, sortBy, limit = 10) {
  const rows = Object.entries(stats.stickers)
    .map(([id, s]) => ({ sticker: STICKER_BY_ID[id], ...s }))
    .filter((r) => r.sticker && r.attempts > 0 && !isExcluded(r.sticker, buffers))
    .map((r) => ({
      sticker: r.sticker,
      attempts: r.attempts,
      accuracy: r.correct / r.attempts,
      avgMs: r.totalMs / r.attempts,
    }));

  const byAccuracy = (a, b) => a.accuracy - b.accuracy || b.avgMs - a.avgMs;
  const byTime = (a, b) => b.avgMs - a.avgMs || a.accuracy - b.accuracy;
  rows.sort(sortBy === 'time' ? byTime : byAccuracy);
  return rows.slice(0, limit);
}

/** Totals over every answer ever recorded. */
export function allTimeTotals(stats) {
  let answered = 0, correct = 0;
  for (const s of Object.values(stats.stickers)) {
    answered += s.attempts;
    correct += s.correct;
  }
  return { answered, correct };
}
