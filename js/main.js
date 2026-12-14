/**
 * Entry point: loads saved data, creates the 3D view and the trainer,
 * and wires the UI panels to them.
 */
import { SCHEME } from './scheme.js';
import { STICKERS, schemeLetters } from './stickers.js';
import { validateScheme } from './validation.js';
import { isExcluded } from './pool.js';
import { emptyStats } from './stats.js';
import { loadStats, saveStats, loadBuffers, loadSettings } from './storage.js';
import { CubeView, isWebGLAvailable } from './view/CubeView.js';
import { Trainer } from './trainer.js';
import { els } from './ui/elements.js';
import { renderQuestionPanel, flashStage, buildLetterPad } from './ui/questionPanel.js';
import { renderStatsPanel } from './ui/statsPanel.js';
import { initSettingsPanel, setSettingsLocked, renderPoolInfo } from './ui/settingsPanel.js';
import { attachKeyboard } from './ui/keyboard.js';

window.__memoTrainerLoaded = true;   // read by js/loadCheck.js

/** Shared app data. Panels read it; the trainer and settings panel change it. */
const store = {
  scheme: SCHEME,
  stats: loadStats(),
  buffers: loadBuffers(),
  settings: loadSettings(),
};

showSchemeProblems(validateScheme(SCHEME));

const view = createView();
const trainer = view && new Trainer({ view, store, onChange: render, onAnswered: flashStage });

initSettingsPanel(store, {
  onSettingsChange() {
    renderPoolInfo(store);
    render();
  },
  onBuffersChange() {
    dimBuffers();
    renderPoolInfo(store);
    render();
  },
});

if (trainer) {
  dimBuffers();
  buildLetterPad(schemeLetters(SCHEME), trainer);
  attachKeyboard(trainer);
  view.onTap = (id) => trainer.tapSticker(id);
  els.startButton.addEventListener('click', () => trainer.start());
  els.nextButton.addEventListener('click', () => trainer.next());
  els.endButton.addEventListener('click', () => trainer.end());
  window.addEventListener('pagehide', () => trainer.end());   // keep a half-finished session in history
}

els.resetButton.addEventListener('click', () => {
  if (!confirm('Reset all statistics and session history? This cannot be undone.')) return;
  store.stats = emptyStats();
  saveStats(store.stats);
  trainer?.resetSessionCounters();
  render();
});

renderPoolInfo(store);
render();

// ---------------------------------------------------------------------------

function render() {
  if (trainer) {
    renderQuestionPanel(trainer, store.settings, store.scheme);
    setSettingsLocked(!!trainer.session);
  } else {
    els.startButton.disabled = true;
  }
  renderStatsPanel(store, trainer?.session);
}

function dimBuffers() {
  view?.setDimmed((sticker) => isExcluded(sticker, store.buffers));
}

/** Creates the 3D view, or shows a message and returns null without WebGL. */
function createView() {
  if (isWebGLAvailable()) {
    try {
      const cubeView = new CubeView(els.stage, STICKERS);
      els.stageMessage.hidden = true;
      return cubeView;
    } catch (error) {
      console.warn('Could not start WebGL:', error);
    }
  }
  els.stageMessage.textContent =
    'WebGL is not available in this browser, so the 3D cube cannot be shown. ' +
    'Try another browser or enable hardware acceleration. Your saved statistics are still listed on the side.';
  els.stageMessage.hidden = false;
  return null;
}

function showSchemeProblems(problems) {
  if (!problems.length) return;
  els.schemeWarning.textContent =
    `⚠ Letter scheme problems (${problems.length}). Affected stickers are left out of practice.\n` +
    problems.join('\n');
  els.schemeWarning.hidden = false;
}
