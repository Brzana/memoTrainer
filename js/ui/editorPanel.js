/** The bar under the cube while the scheme editor is open. */
import { els } from './elements.js';
import { STICKER_BY_ID, describe } from '../stickers.js';

const shortName = (id) => {
  const s = STICKER_BY_ID[id];
  return `${s.piece} ${s.face}`;
};

let focusedForId = null;   // selection the input was last focused for

/** Hooks the editor's buttons and letter input up to the editor. */
export function initEditorPanel(editor) {
  els.editorDoneButton.addEventListener('click', () => editor.close());
  els.editorClearButton.addEventListener('click', () => editor.clearLetter());
  els.editorCancelButton.addEventListener('click', () => editor.cancelSelection());
  els.editorCopyButton.addEventListener('click', () => editor.copyAsCode());
  els.editorResetButton.addEventListener('click', () => {
    if (confirm('Discard the letters edited in the browser and use js/scheme.js again?')) editor.resetToFile();
  });
  els.exportCloseButton.addEventListener('click', () => editor.closeExport());
  els.exportDialog.addEventListener('close', () => editor.closeExport());   // also fires on Esc

  const input = els.editorInput;
  input.addEventListener('input', () => {
    const typed = input.value.slice(-1);
    input.value = '';
    if (typed) editor.setLetter(typed);
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      editor.cancelSelection();
    }
  });
}

export function renderEditorPanel(editor) {
  els.questionBar.hidden = editor.active;
  els.editorBar.hidden = !editor.active;
  if (!editor.active) {
    focusedForId = null;
    return;
  }

  const { selected, hovered, message } = editor;
  if (selected) {
    els.editorTitle.textContent = describe(selected);
  } else if (hovered) {
    els.editorTitle.textContent = `${describe(hovered)}: ${editor.letterFor(hovered.id) ?? 'no letter'}`;
  } else {
    els.editorTitle.textContent = 'Edit letter scheme';
  }
  els.editorMessage.textContent = message.text;
  els.editorMessage.className = `bar-detail ${message.tone}`;

  renderLetterInput(editor);
  els.editorClearButton.hidden = !selected;
  els.editorCancelButton.hidden = !selected;
  renderIssues(editor.issues);
  renderExportDialog(editor.exportSource);
}

function renderExportDialog(source) {
  const dialog = els.exportDialog;
  if (source !== null && !dialog.open) {
    els.exportText.value = source;
    dialog.showModal();
    els.exportText.focus();
    els.exportText.select();
  } else if (source === null && dialog.open) {
    dialog.close();
  }
}

/** Shows the input while a sticker is selected and focuses it once per selection. */
function renderLetterInput(editor) {
  const input = els.editorInput;
  input.hidden = !editor.selected;
  if (!editor.selected) {
    focusedForId = null;
    return;
  }
  input.placeholder = editor.letterFor(editor.selectedId) ?? '?';
  if (focusedForId !== editor.selectedId) {
    focusedForId = editor.selectedId;
    input.value = '';
    input.focus();
  }
}

function renderIssues({ duplicates, missing, invalid }) {
  const lines = duplicates.map((d) =>
    `<div class="issue conflict">${d.type} ${d.letter}: ${d.ids.map(shortName).join(', ')}</div>`);
  const noLetter = missing.length + invalid.length;
  if (noLetter) {
    lines.push(`<div class="issue missing">${noLetter} sticker${noLetter > 1 ? 's' : ''} without a letter (amber)</div>`);
  }
  const head = duplicates.length ? '<div class="issue-head">Duplicate letters (red frames on the cube):</div>' : '';
  els.editorIssues.innerHTML = lines.length
    ? head + lines.join('')
    : '<div class="issue ok">No conflicts. Every sticker has its own letter.</div>';
}

/** The "Letter scheme" card in the side panel. */
export function renderSchemeCard(store, editor, sessionRunning) {
  els.schemeStatus.textContent = store.schemeIsCustom
    ? 'Using letters edited in the browser (they override js/scheme.js).'
    : 'Using the letters from js/scheme.js.';
  els.editSchemeButton.disabled = sessionRunning || !editor || editor.active;
}
