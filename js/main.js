/**
 * Entry point: loads saved data, creates the 3D view, the trainer and the
 * scheme editor, and wires the UI panels to them.
 */
import { SCHEME } from './scheme.js';
import { STICKERS, schemeLetters } from './stickers.js';
import { validateScheme } from './validation.js';
import { isExcluded } from './pool.js';
import { emptyStats } from './stats.js';
import { loadStats, saveStats, loadBuffers, loadSettings, loadSchemeOverride } from './storage.js';
import { CubeView, isWebGLAvailable } from './view/CubeView.js';
import { Trainer } from './trainer.js';
import { SchemeEditor } from './schemeEditor.js';
import { els } from './ui/elements.js';
import { renderQuestionPanel, flashStage, buildLetterPad } from './ui/questionPanel.js';
import { renderStatsPanel } from './ui/statsPanel.js';
import { initSettingsPanel, setSettingsLocked, renderPoolInfo, renderModeOptions } from './ui/settingsPanel.js';
import { initEditorPanel, renderEditorPanel, renderSchemeCard } from './ui/editorPanel.js';
import { attachKeyboard } from './ui/keyboard.js';

window.__memoTrainerLoaded = true;   // read by js/loadCheck.js

/** Shared app data. Panels read it; the trainer, editor and settings panel change it. */
const schemeOverride = loadSchemeOverride();
const store = {
  scheme: schemeOverride ?? { ...SCHEME },
  schemeIsCustom: !!schemeOverride,   // true when letters were edited in the browser
  stats: loadStats(),
  buffers: loadBuffers(),
  settings: loadSettings(),
};

const view = createView();
const trainer = view && new Trainer({ view, store, onChange: render, onAnswered: flashStage });
const editor = view && new SchemeEditor({ view, store, onChange: render, onSchemeChange: onSchemeChange });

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

if (view) {
  dimBuffers();
  initEditorPanel(editor);
  attachKeyboard({ trainer, editor });
  view.onTap = (id) => (editor.active ? editor.tap(id) : trainer.tapSticker(id));
  view.onHover = (id) => editor.hover(id);
  els.startButton.addEventListener('click', () => trainer.start());
  els.nextButton.addEventListener('click', () => trainer.next());
  els.endButton.addEventListener('click', () => trainer.end());
  els.editSchemeButton.addEventListener('click', () => {
    trainer.end();   // clears any leftover feedback; no session can be running here
    editor.open();
  });
  window.addEventListener('pagehide', () => trainer.end());   // keep a half-finished session in history
}

els.resetButton.addEventListener('click', () => {
  if (!confirm('Reset all statistics and session history? This cannot be undone.')) return;
  store.stats = emptyStats();
  saveStats(store.stats);
  trainer?.resetSessionCounters();
  render();
});

onSchemeChange();

// ---------------------------------------------------------------------------

function render() {
  renderModeOptions(store.settings);
  if (view) {
    renderQuestionPanel(trainer, store.settings, store.scheme);
    renderEditorPanel(editor);
    setSettingsLocked(!!trainer.session);
  } else {
    els.startButton.disabled = true;
  }
  renderSchemeCard(store, editor, !!trainer?.session);
  renderStatsPanel(store, trainer?.session);
}

/** Everything that depends on the letters: warning bar, letter pad, pool size. */
function onSchemeChange() {
  showSchemeProblems(validateScheme(store.scheme));
  if (trainer) buildLetterPad(schemeLetters(store.scheme), trainer);
  renderPoolInfo(store);
  render();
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
  els.schemeWarning.hidden = !problems.length;
  els.schemeWarning.textContent = problems.length
    ? `⚠ Letter scheme problems (${problems.length}). Stickers without a valid letter are left out of practice. ` +
      'Fix them with "Edit scheme on the cube".\n' + problems.join('\n')
    : '';
}
