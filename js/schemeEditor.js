/**
 * Scheme editor: change letters by clicking stickers on the 3D cube.
 *
 * While open, every corner and edge sticker shows its letter. Hovering a
 * sticker highlights it the way practice mode does; clicking it selects it
 * for editing (cyan ring) and the panel asks for a letter. Stickers that share
 * a letter with another sticker of the same type get a red frame; stickers
 * without a letter get an amber one.
 *
 * Edits are saved to localStorage and override js/scheme.js until reset.
 * Like the trainer, the editor changes its public state and calls onChange().
 */
import { HIGHLIGHT } from './config.js';
import { SCHEME } from './scheme.js';
import { LETTER_STICKERS, STICKER_BY_ID, letterOf, describe } from './stickers.js';
import { findSchemeIssues } from './validation.js';
import { schemeToSource } from './schemeExport.js';
import { saveSchemeOverride, clearSchemeOverride } from './storage.js';

const BADGE = { conflict: '#ff3b4f', missing: '#e8960c' };

export class SchemeEditor {
  active = false;
  /** sticker under the mouse (corner/edge only) */
  hoveredId = null;
  /** sticker being edited */
  selectedId = null;
  /** status line: { tone: ''|'ok'|'bad'|'info', text } */
  message = { tone: '', text: '' };
  /** scheme source shown in a dialog when the clipboard is unavailable, else null */
  exportSource = null;

  /**
   * @param {Object} deps
   * @param {import('./view/CubeView.js').CubeView} deps.view
   * @param {{scheme: Object, schemeIsCustom: boolean}} deps.store
   * @param {() => void} deps.onChange        re-render the UI
   * @param {() => void} deps.onSchemeChange  the scheme itself changed
   */
  constructor({ view, store, onChange, onSchemeChange }) {
    this.view = view;
    this.store = store;
    this.onChange = onChange;
    this.onSchemeChange = onSchemeChange;
  }

  get issues() {
    return findSchemeIssues(this.store.scheme);
  }

  get selected() {
    return this.selectedId ? STICKER_BY_ID[this.selectedId] : null;
  }

  get hovered() {
    return this.hoveredId ? STICKER_BY_ID[this.hoveredId] : null;
  }

  letterFor(id) {
    return letterOf(STICKER_BY_ID[id], this.store.scheme);
  }

  // ---------------------------------------------------------------- open / close

  open() {
    this.active = true;
    this.selectedId = null;
    this.hoveredId = null;
    this.view.setStandardOrientation();
    this.#say('', 'Hover a sticker to highlight it; click it to change its letter. Drag to see the other faces.');
    this.#redrawCube();
  }

  close() {
    this.active = false;
    this.selectedId = null;
    this.hoveredId = null;
    this.view.clearHighlights();
    this.view.setLabels(null);
    this.view.setMarkers(new Map());
    this.onChange();
  }

  // ---------------------------------------------------------------- pointer

  hover(id) {
    if (!this.active) return;
    this.hoveredId = id && STICKER_BY_ID[id].type !== 'center' ? id : null;
    this.#redrawHighlights();
    this.onChange();
  }

  tap(id) {
    if (!this.active) return;
    if (!id) {
      this.cancelSelection();
      return;
    }
    if (STICKER_BY_ID[id].type === 'center') {
      this.#say('info', 'Centers have no letter.');
      return;
    }
    this.selectedId = id;
    this.#say('', `Type the letter for ${describe(STICKER_BY_ID[id])}.`);
    this.#redrawHighlights();
  }

  // ---------------------------------------------------------------- editing

  /** Sets the selected sticker's letter. Anything but one letter A–Z is refused. */
  setLetter(input) {
    const sticker = this.selected;
    if (!sticker) return;
    if (!/^[A-Za-z]$/.test(input)) {
      this.#say('bad', 'Use a single letter A–Z.');
      return;
    }
    const letter = input.toUpperCase();
    this.selectedId = null;   // before #commit, which redraws the highlights
    this.#commit({ ...this.store.scheme, [sticker.id]: letter });

    const clash = this.issues.duplicates.find((d) => d.ids.includes(sticker.id));
    if (clash) {
      const others = clash.ids.filter((id) => id !== sticker.id).map((id) => describe(STICKER_BY_ID[id]));
      this.#say('bad', `${letter} set, but it is also used by ${others.join(' and ')}.`);
    } else {
      this.#say('ok', `${letter}: ${describe(sticker)}.`);
    }
  }

  /** Removes the selected sticker's letter (it is then left out of practice). */
  clearLetter() {
    const sticker = this.selected;
    if (!sticker) return;
    const { [sticker.id]: _removed, ...rest } = this.store.scheme;
    this.selectedId = null;   // before #commit, which redraws the highlights
    this.#commit(rest);
    this.#say('info', `Letter removed from ${describe(sticker)}.`);
  }

  cancelSelection() {
    if (!this.selectedId) return;
    this.selectedId = null;
    this.#say('', 'Hover a sticker to highlight it; click it to change its letter.');
    this.#redrawHighlights();
  }

  /** Throws away browser edits and goes back to js/scheme.js. */
  resetToFile() {
    clearSchemeOverride();
    this.store.scheme = { ...SCHEME };
    this.store.schemeIsCustom = false;
    this.selectedId = null;
    this.onSchemeChange();
    this.#say('info', 'Back to the scheme from js/scheme.js.');
    this.#redrawCube();
  }

  /**
   * Copies the scheme as source code to paste into js/scheme.js. If the
   * browser refuses clipboard access, the code is shown for copying by hand.
   */
  async copyAsCode() {
    const source = schemeToSource(this.store.scheme);
    try {
      await navigator.clipboard.writeText(source);
      this.#say('ok', 'Copied. Paste it over the SCHEME block in js/scheme.js.');
    } catch {
      this.exportSource = source;
      this.#say('info', 'The browser blocked the clipboard, so the code is shown for copying by hand.');
    }
  }

  closeExport() {
    if (this.exportSource === null) return;
    this.exportSource = null;
    this.onChange();
  }

  // ---------------------------------------------------------------- internals

  #commit(scheme) {
    this.store.scheme = scheme;
    this.store.schemeIsCustom = true;
    saveSchemeOverride(scheme);
    this.onSchemeChange();
    this.#redrawCube();
  }

  /** Letters, conflict badges and frames on every corner and edge sticker. */
  #redrawCube() {
    const { missing, invalid, conflictIds } = this.issues;
    const missingIds = new Set([...missing, ...invalid]);
    const labels = new Map();
    const markers = new Map();

    for (const sticker of LETTER_STICKERS) {
      const letter = letterOf(sticker, this.store.scheme);
      if (conflictIds.has(sticker.id)) {
        labels.set(sticker.id, { text: letter, badge: BADGE.conflict });
        markers.set(sticker.id, HIGHLIGHT.conflict);
      } else if (missingIds.has(sticker.id)) {
        labels.set(sticker.id, { text: '?', badge: BADGE.missing });
        markers.set(sticker.id, HIGHLIGHT.missing);
      } else {
        labels.set(sticker.id, { text: letter, badge: null });
      }
    }

    this.view.setLabels(labels);
    this.view.setMarkers(markers);
    this.#redrawHighlights();
  }

  /** Hovered sticker pulses with the practice-mode ring; the selected one gets a cyan ring. */
  #redrawHighlights() {
    this.view.clearHighlights();
    if (this.hoveredId && this.hoveredId !== this.selectedId) {
      this.view.setPulsing(this.hoveredId);
      this.view.showRing(0, this.hoveredId, HIGHLIGHT.target);
    }
    if (this.selectedId) {
      this.view.showRing(1, this.selectedId, HIGHLIGHT.selected);
    }
  }

  #say(tone, text) {
    this.message = { tone, text };
    this.onChange();
  }
}
