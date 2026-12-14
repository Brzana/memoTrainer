/**
 * Settings and buffer controls.
 *
 * Settings inputs are bound generically: any element with
 * data-setting="<key>" reads and writes store.settings[key]
 * (checkboxes as booleans, data-number selects as numbers).
 */
import { els } from './elements.js';
import { CORNER_POSITIONS, EDGE_POSITIONS, LETTER_STICKERS } from '../stickers.js';
import { buildPool, emptyPoolReason, isExcluded } from '../pool.js';
import { saveSettings, saveBuffers } from '../storage.js';

/**
 * @param {Object} store
 * @param {Object} callbacks
 * @param {() => void} callbacks.onSettingsChange
 * @param {() => void} callbacks.onBuffersChange
 */
export function initSettingsPanel(store, { onSettingsChange, onBuffersChange }) {
  for (const input of els.settingInputs) {
    const key = input.dataset.setting;
    const isCheckbox = input.type === 'checkbox';
    if (isCheckbox) input.checked = !!store.settings[key];
    else input.value = String(store.settings[key]);

    input.addEventListener('change', () => {
      store.settings[key] = isCheckbox ? input.checked
        : 'number' in input.dataset ? Number(input.value)
        : input.value;
      saveSettings(store.settings);
      onSettingsChange();
    });
  }

  fillBufferSelect(els.cornerBuffer, CORNER_POSITIONS, store.buffers.corner);
  fillBufferSelect(els.edgeBuffer, EDGE_POSITIONS, store.buffers.edge);
  const onBufferSelect = () => {
    store.buffers = { corner: els.cornerBuffer.value, edge: els.edgeBuffer.value };
    saveBuffers(store.buffers);
    onBuffersChange();
  };
  els.cornerBuffer.addEventListener('change', onBufferSelect);
  els.edgeBuffer.addEventListener('change', onBufferSelect);
}

function fillBufferSelect(select, positions, selected) {
  select.replaceChildren(
    new Option('None', 'none'),
    ...positions.map((p) => new Option(p, p)),
  );
  select.value = selected;
}

/** Question type, pieces, length and buffers cannot change mid-session. */
export function setSettingsLocked(locked) {
  for (const el of els.lockedDuringSession) el.disabled = locked;
  els.lockNote.hidden = !locked;
}

/** Recap mode has no session length and no weighting: hide those options. */
export function renderModeOptions(settings) {
  const isRecap = settings.mode === 'recap';
  els.sessionLengthRow.hidden = isRecap;
  els.focusWeakRow.hidden = isRecap;
  els.recapNote.hidden = !isRecap;
}

/** "43 stickers in the pool. Excluded: …", or an error when the pool is empty. */
export function renderPoolInfo(store) {
  const { settings, buffers, scheme } = store;
  const pool = buildPool(settings.pieceFilter, buffers, scheme);
  if (!pool.length) {
    els.poolInfo.className = 'note error';
    els.poolInfo.textContent = emptyPoolReason(settings.pieceFilter);
    return;
  }
  const excludedOfType = (type) => LETTER_STICKERS.filter((s) => s.type === type && isExcluded(s, buffers)).length;
  els.poolInfo.className = 'note';
  els.poolInfo.textContent =
    `${pool.length} stickers in the pool. Excluded: ${excludedOfType('corner')} corner + ` +
    `${excludedOfType('edge')} edge buffer stickers (dimmed on the cube).`;
}
