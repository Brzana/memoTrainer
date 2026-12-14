import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyStats, newSession, recordAnswer, archiveSession, isSessionComplete, weakestStickers, allTimeTotals } from '../js/stats.js';
import { DEFAULT_SETTINGS } from '../js/config.js';

const BUFFERS = { corner: 'UFR', edge: 'UF' };

function setup(sessionLength = 2) {
  const stats = emptyStats();
  const session = newSession({ ...DEFAULT_SETTINGS, sessionLength }, BUFFERS);
  return { stats, session };
}

test('recordAnswer updates the sticker and the session', () => {
  const { stats, session } = setup();
  recordAnswer(stats, session, 'UBL-corner-U', true, 1000);
  recordAnswer(stats, session, 'UBL-corner-U', false, 3000);
  assert.deepEqual(stats.stickers['UBL-corner-U'], { attempts: 2, correct: 1, totalMs: 4000 });
  assert.equal(session.answered, 2);
  assert.equal(session.correct, 1);
  assert.equal(session.totalMs, 4000);
});

test('a session is complete after its length; 0 means unlimited', () => {
  const { stats, session } = setup(2);
  recordAnswer(stats, session, 'UBL-corner-U', true, 1);
  assert.equal(isSessionComplete(session), false);
  recordAnswer(stats, session, 'UBL-corner-U', true, 1);
  assert.equal(isSessionComplete(session), true);

  const unlimited = setup(0);
  recordAnswer(unlimited.stats, unlimited.session, 'UBL-corner-U', true, 1);
  assert.equal(isSessionComplete(unlimited.session), false);
});

test('only sessions with answers are archived', () => {
  const { stats, session } = setup();
  archiveSession(stats, session);
  assert.equal(stats.sessions.length, 0);
  recordAnswer(stats, session, 'UBL-corner-U', true, 1);
  archiveSession(stats, session);
  assert.equal(stats.sessions.length, 1);
  assert.equal(stats.sessions[0].cornerBuffer, 'UFR');
});

test('weakest stickers ignore buffers and sort by accuracy or time', () => {
  const { stats, session } = setup(0);
  recordAnswer(stats, session, 'UFR-corner-U', false, 9000);   // buffer: must not appear
  recordAnswer(stats, session, 'UBL-corner-U', false, 1000);   // 0%, fast
  recordAnswer(stats, session, 'UB-edge-U', true, 5000);       // 100%, slow

  const byAccuracy = weakestStickers(stats, BUFFERS, 'accuracy').map((r) => r.sticker.id);
  assert.deepEqual(byAccuracy, ['UBL-corner-U', 'UB-edge-U']);

  const byTime = weakestStickers(stats, BUFFERS, 'time').map((r) => r.sticker.id);
  assert.deepEqual(byTime, ['UB-edge-U', 'UBL-corner-U']);
});

test('allTimeTotals sums every sticker', () => {
  const { stats, session } = setup(0);
  recordAnswer(stats, session, 'UBL-corner-U', true, 1);
  recordAnswer(stats, session, 'UB-edge-U', false, 1);
  assert.deepEqual(allTimeTotals(stats), { answered: 2, correct: 1 });
});

test('a recap session lasts exactly one pass through its deck', () => {
  const stats = emptyStats();
  const deck = ['UBL-corner-U', 'UB-edge-U', 'DF-edge-D'];
  const session = newSession({ ...DEFAULT_SETTINGS, mode: 'recap', sessionLength: 10 }, BUFFERS, deck);
  assert.equal(session.mode, 'recap');
  assert.equal(session.length, 3);   // the deck size, not sessionLength

  const asked = [];
  while (!isSessionComplete(session)) {
    const id = session.deck.pop();
    asked.push(id);
    recordAnswer(stats, session, id, id !== 'UB-edge-U', 1);
  }
  assert.deepEqual([...asked].sort(), [...deck].sort());
  assert.equal(session.deck.length, 0);
  assert.deepEqual(session.missed, ['UB-edge-U']);
  assert.deepEqual(deck, ['UBL-corner-U', 'UB-edge-U', 'DF-edge-D']);   // caller's deck untouched
});
