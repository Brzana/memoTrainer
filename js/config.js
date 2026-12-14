/** App-wide settings that are not part of the letter scheme. */

/** Sticker colour per face. Default: Western colour scheme (U white, F green, R red). */
export const COLORS = {
  U: { hex: '#f5f5f5', name: 'white' },
  D: { hex: '#ffd500', name: 'yellow' },
  F: { hex: '#009e49', name: 'green' },
  B: { hex: '#0a4fd0', name: 'blue' },
  L: { hex: '#ff6c00', name: 'orange' },
  R: { hex: '#d01226', name: 'red' },
};

/** Ring colours drawn around stickers. */
export const HIGHLIGHT = {
  target: 0xff2bd6,   // the sticker being asked about
  reveal: 0x22e6ff,   // the correct sticker after a wrong tap
  correct: 0x2ecc71,
  wrong: 0xff3b4f,
  selected: 0x22e6ff,   // scheme editor: the sticker being edited
  conflict: 0xff3b4f,   // scheme editor: duplicate letter
  missing: 0xffb020,    // scheme editor: no letter yet
};

/** How long feedback stays before the next question (Space/Enter skips it). */
export const FEEDBACK_DELAY_MS = { correct: 650, wrong: 2600 };

/**
 * Minimum cosine between a sticker's normal and the direction to the camera
 * for it to count as visible. 0 = anything facing the camera at all;
 * 0.3 rejects stickers seen at a very flat angle.
 */
export const VISIBILITY_MIN_COS = 0.3;

/**
 * How many stickers of the target's piece must be visible, counting the target.
 * 2 = the target plus at least one other sticker of the same corner/edge,
 * so you can tell which piece it is. 1 = only the target itself.
 */
export const MIN_VISIBLE_PIECE_STICKERS = 2;

export const DEFAULT_BUFFERS = { corner: 'UFR', edge: 'UF' };

export const DEFAULT_SETTINGS = {
  mode: 'practice',                    // 'practice' (random, can repeat) | 'recap' (every sticker once)
  questionType: 'sticker-to-letter',   // or 'letter-to-sticker'
  pieceFilter: 'all',                  // 'all' | 'corner' | 'edge'
  sessionLength: 20,                   // 0 = unlimited
  submitOnSingleLetter: true,
  waitAfterWrong: false,
  focusWeak: false,
  showLetterPad: null,                 // null = decide from the device (on for touch screens)
  weakestSortBy: 'accuracy',           // or 'time'
};

export const SESSION_HISTORY_LIMIT = 100;

export const STORAGE_KEYS = {
  stats: 'memoTrainer.stats.v2',
  buffers: 'memoTrainer.buffers.v2',
  settings: 'memoTrainer.settings.v2',
  scheme: 'memoTrainer.scheme.v1',     // scheme edited in the browser (overrides js/scheme.js)
};
