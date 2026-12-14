/**
 * Question flow: the session state machine.
 *
 *   idle ──start()──▶ asking ──answer──▶ feedback ──next()──▶ asking ...
 *     ▲                                      │
 *     └─────────── end() / session complete ─┘
 *
 * Two modes (settings.mode):
 *   practice  each question is drawn at random from the pool; stickers can repeat.
 *   recap     the pool is shuffled into a deck at start; each question pops the
 *             next sticker until the deck is empty, so every sticker comes up once.
 *
 * The trainer owns the session and the current question, tells the CubeView
 * what to highlight, records statistics, and calls onChange() so the UI can
 * re-render from its public fields (phase, session, targetId, typed, feedback).
 */
import { FEEDBACK_DELAY_MS, HIGHLIGHT, MIN_VISIBLE_PIECE_STICKERS } from './config.js';
import { STICKER_BY_ID, LETTER_STICKERS, letterOf, describe, pieceStickers } from './stickers.js';
import { buildPool, emptyPoolReason, isExcluded, pickWeighted, weaknessWeight, shuffled } from './pool.js';
import { newSession, recordAnswer, archiveSession, isSessionComplete } from './stats.js';
import { saveStats } from './storage.js';

const MAX_ORIENTATION_TRIES = 80;
const NO_FEEDBACK = { tone: '', title: '', detail: '' };

export class Trainer {
  /** 'idle' | 'asking' | 'feedback' */
  phase = 'idle';
  /** running session (see stats.newSession) or null */
  session = null;
  /** id of the sticker being asked about */
  targetId = null;
  /** letter typed so far (sticker → letter mode) */
  typed = '';
  /** message under the question: { tone: ''|'ok'|'bad'|'info', title, detail } */
  feedback = NO_FEEDBACK;

  #lastTargetId = null;
  #questionStartedAt = 0;
  #advanceTimer = 0;

  /**
   * @param {Object} deps
   * @param {import('./view/CubeView.js').CubeView} deps.view
   * @param {{stats, buffers, settings, scheme}} deps.store  shared app data
   * @param {() => void} deps.onChange           re-render the UI
   * @param {(correct: boolean) => void} deps.onAnswered  e.g. flash the stage
   */
  constructor({ view, store, onChange, onAnswered }) {
    this.view = view;
    this.store = store;
    this.onChange = onChange;
    this.onAnswered = onAnswered;
  }

  /** Question type of the running session, or the selected one when idle. */
  get questionType() {
    return this.session?.questionType ?? this.store.settings.questionType;
  }

  get target() {
    return this.targetId ? STICKER_BY_ID[this.targetId] : null;
  }

  // ---------------------------------------------------------------- session

  start() {
    if (this.session) return;
    const { settings, buffers } = this.store;
    const pool = this.#pool();
    if (!pool.length) {
      this.#setFeedback('info', 'Nothing to practise', emptyPoolReason(settings.pieceFilter));
      return;
    }
    const deck = settings.mode === 'recap' ? shuffled(pool.map((s) => s.id)) : [];
    this.session = newSession(settings, buffers, deck);
    this.#lastTargetId = null;
    this.next();
  }

  end() {
    clearTimeout(this.#advanceTimer);
    const finished = this.session;
    if (finished) {
      archiveSession(this.store.stats, finished);
      saveStats(this.store.stats);
    }
    this.session = null;
    this.phase = 'idle';
    this.targetId = null;
    this.typed = '';
    this.view.clearHighlights();

    if (finished?.answered) {
      const { answered, correct, totalMs } = finished;
      const isRecap = finished.mode === 'recap';
      const title = isRecap
        ? (finished.deck.length ? `Recap stopped (${answered}/${finished.length})` : 'Recap complete')
        : 'Session done';
      this.#setFeedback(correct === answered ? 'ok' : '',
        `${title}: ${correct}/${answered} (${Math.round(100 * correct / answered)}%)`,
        `Average time ${(totalMs / answered / 1000).toFixed(2)} s.` + this.#missedSummary(finished));
    } else {
      this.#setFeedback('', '', '');
    }
  }

  next() {
    clearTimeout(this.#advanceTimer);
    if (!this.session) return;
    if (isSessionComplete(this.session)) {
      this.end();
      return;
    }

    this.view.clearHighlights();
    this.targetId = this.session.mode === 'recap'
      ? this.#orientFor(this.session.deck.pop())
      : this.#chooseTargetAndOrientation();
    this.#lastTargetId = this.targetId;
    this.typed = '';
    this.phase = 'asking';

    if (this.questionType === 'sticker-to-letter') {
      this.view.setPulsing(this.targetId);
      this.view.showRing(0, this.targetId, HIGHLIGHT.target);
    }
    this.feedback = NO_FEEDBACK;
    this.#questionStartedAt = performance.now();
    this.onChange();
  }

  /** Statistics were reset while a session runs: restart its counters. */
  resetSessionCounters() {
    if (!this.session) return;
    Object.assign(this.session, { answered: 0, correct: 0, totalMs: 0 });
  }

  // ---------------------------------------------------------------- input

  /** A letter key or letter-pad button (sticker → letter mode only). */
  typeLetter(letter) {
    if (this.phase !== 'asking' || this.questionType !== 'sticker-to-letter') return;
    this.typed = letter.toUpperCase();
    if (this.store.settings.submitOnSingleLetter) this.#answer(this.typed);
    else this.onChange();
  }

  eraseLetter() {
    if (this.phase !== 'asking' || !this.typed) return;
    this.typed = '';
    this.onChange();
  }

  submitTyped() {
    if (this.phase === 'asking' && this.typed && this.questionType === 'sticker-to-letter') {
      this.#answer(this.typed);
    }
  }

  /** A tap on the cube. id is null when the tap missed every sticker. */
  tapSticker(id) {
    if (this.phase === 'feedback') {
      this.next();
      return;
    }
    if (!id) return;
    const sticker = STICKER_BY_ID[id];

    if (this.phase === 'idle') {
      this.#explainSticker(sticker);
    } else if (this.questionType === 'letter-to-sticker') {
      if (sticker.type === 'center') {
        this.#setFeedback('info', 'That is a center', 'Centers have no letter. Try again.');
      } else {
        this.#answer(sticker);
      }
    }
  }

  // ---------------------------------------------------------------- internals

  #pool() {
    const { settings, buffers, scheme } = this.store;
    return buildPool(settings.pieceFilter, buffers, scheme);
  }

  /**
   * Randomizes the cube until at least one pool sticker can be asked (see
   * #canAsk), then picks one of those. With a tiny pool this can fail, so as a
   * last resort the cube is turned so a random pool sticker's piece faces the viewer.
   */
  #chooseTargetAndOrientation() {
    const pool = this.#pool();
    for (let i = 0; i < MAX_ORIENTATION_TRIES; i++) {
      this.view.randomizeOrientation();
      const picked = this.#pickAskable(pool);
      if (picked) return picked.id;
    }
    const fallback = pool[Math.floor(Math.random() * pool.length)];
    this.view.turnPieceToViewer(fallback.id);
    return fallback.id;
  }

  /**
   * Recap mode: the sticker is already chosen, so randomize the cube until it
   * can be asked, or turn its piece to the viewer as a last resort.
   */
  #orientFor(id) {
    const sticker = STICKER_BY_ID[id];
    for (let i = 0; i < MAX_ORIENTATION_TRIES; i++) {
      this.view.randomizeOrientation();
      if (this.#canAsk(sticker)) return id;
    }
    this.view.turnPieceToViewer(id);
    return id;
  }

  /** " Missed: A (UBL U), K (…)." for the end-of-session message, or ''. */
  #missedSummary(session) {
    const ids = [...new Set(session.missed)];
    if (!ids.length) return '';
    const items = ids.map((id) => {
      const sticker = STICKER_BY_ID[id];
      return `${letterOf(sticker, this.store.scheme)} (${sticker.piece} ${sticker.face})`;
    });
    return ` Missed: ${items.join(', ')}.`;
  }

  /**
   * A sticker can be asked when it is visible and enough other stickers of its
   * piece are visible too (MIN_VISIBLE_PIECE_STICKERS). A lone sticker with its
   * neighbours hidden is too hard to place on the cube.
   */
  #canAsk(sticker) {
    if (!this.view.isVisible(sticker.id)) return false;
    const visible = pieceStickers(sticker).filter((s) => this.view.isVisible(s.id)).length;
    return visible >= MIN_VISIBLE_PIECE_STICKERS;
  }

  #pickAskable(pool) {
    let candidates = pool.filter((s) => this.#canAsk(s));
    if (candidates.length > 1) candidates = candidates.filter((s) => s.id !== this.#lastTargetId);
    const { settings, stats } = this.store;
    const weight = settings.focusWeak ? (s) => weaknessWeight(stats.stickers[s.id]) : () => 1;
    return pickWeighted(candidates, weight);
  }

  /**
   * Scores an answer: a letter in sticker → letter mode, a sticker in
   * letter → sticker mode. A tapped sticker counts if it has the same letter
   * and piece type, so a scheme with an accidental duplicate is not punished.
   */
  #isCorrect(answer) {
    const wanted = letterOf(this.target, this.store.scheme);
    if (this.questionType === 'sticker-to-letter') return answer === wanted;
    return answer.type === this.target.type && letterOf(answer, this.store.scheme) === wanted;
  }

  #answer(answer) {
    if (this.phase !== 'asking') return;
    const ms = performance.now() - this.#questionStartedAt;
    const correct = this.#isCorrect(answer);

    this.phase = 'feedback';
    recordAnswer(this.store.stats, this.session, this.targetId, correct, ms);
    saveStats(this.store.stats);

    this.feedback = this.questionType === 'sticker-to-letter'
      ? this.#letterFeedback(answer, correct, ms)
      : this.#stickerFeedback(answer, correct, ms);

    this.onAnswered(correct);
    this.onChange();

    const delay = correct ? FEEDBACK_DELAY_MS.correct
      : this.store.settings.waitAfterWrong ? 0 : FEEDBACK_DELAY_MS.wrong;
    if (delay) this.#advanceTimer = setTimeout(() => this.next(), delay);
  }

  #letterFeedback(typedLetter, correct, ms) {
    const target = this.target;
    const letter = letterOf(target, this.store.scheme);
    if (correct) return { tone: 'ok', title: `✓ ${seconds(ms)}`, detail: `${letter}: ${describe(target)}` };

    const typedSticker = LETTER_STICKERS.find((s) =>
      s.type === target.type && letterOf(s, this.store.scheme) === typedLetter);
    return {
      tone: 'bad',
      title: `✗ Correct letter: ${letter}`,
      detail: `Sticker: ${describe(target)}.` +
        (typedSticker ? ` You typed ${typedLetter}, which is ${describe(typedSticker)}.` : ''),
    };
  }

  #stickerFeedback(tapped, correct, ms) {
    const target = this.target;
    const letter = letterOf(target, this.store.scheme);
    if (correct) {
      this.view.showRing(0, target.id, HIGHLIGHT.correct);
      return { tone: 'ok', title: `✓ ${seconds(ms)}`, detail: `${letter}: ${describe(target)}` };
    }
    this.view.showRing(0, target.id, HIGHLIGHT.reveal);
    this.view.showRing(1, tapped.id, HIGHLIGHT.wrong);
    const tappedLetter = letterOf(tapped, this.store.scheme);
    return {
      tone: 'bad',
      title: `✗ ${letter} is the cyan sticker`,
      detail: `${letter}: ${describe(target)}. You tapped ${tappedLetter ? tappedLetter + ', ' : ''}${describe(tapped)} (red).`,
    };
  }

  /** Idle mode: tapping a sticker shows what it is, as a learning aid. */
  #explainSticker(sticker) {
    if (sticker.type === 'center') {
      this.#setFeedback('', `${sticker.face} center`, 'No letter.');
      return;
    }
    const isBuffer = isExcluded(sticker, this.store.buffers);
    this.#setFeedback('', letterOf(sticker, this.store.scheme) ?? '?',
      describe(sticker) + (isBuffer ? ' (buffer, excluded)' : ''));
  }

  #setFeedback(tone, title, detail) {
    this.feedback = { tone, title, detail };
    this.onChange();
  }
}

const seconds = (ms) => `${(ms / 1000).toFixed(2)} s`;
