/**
 * Keyboard shortcuts.
 *
 * Practice:
 *   A–Z        type a letter (sticker → letter mode)
 *   Backspace  erase the typed letter
 *   Enter      start a session / submit / next question
 *   Space      next question
 *   Escape     end the session
 *
 * Scheme editor (the letter box handles typing while it has focus):
 *   A–Z               set the selected sticker's letter
 *   Delete/Backspace  remove the selected sticker's letter
 *   Escape            deselect, or close the editor when nothing is selected
 */
export function attachKeyboard({ trainer, editor }) {
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || isTypingInFormField(e.target)) return;
    if (editor.active) handleEditorKey(editor, e);
    else handlePracticeKey(trainer, e);
  });

  // Clicked buttons and checkboxes would keep focus, and Space/Enter would
  // then activate them a second time. Drop focus right after the click.
  document.addEventListener('click', (e) => {
    e.target.closest('button, input[type=checkbox]')?.blur();
  });
  // A focused dropdown swallows keys; release it once a value is picked.
  document.addEventListener('change', (e) => {
    if (e.target.tagName === 'SELECT') e.target.blur();
  });
}

function handlePracticeKey(trainer, e) {
  switch (e.key) {
    case 'Enter':
    case ' ':
      e.preventDefault();
      if (trainer.phase === 'feedback') trainer.next();
      else if (trainer.phase === 'idle' && e.key === 'Enter') trainer.start();
      else if (trainer.phase === 'asking' && e.key === 'Enter') trainer.submitTyped();
      break;
    case 'Backspace':
      if (trainer.phase === 'asking') {
        e.preventDefault();
        trainer.eraseLetter();
      }
      break;
    case 'Escape':
      trainer.end();
      break;
    default:
      if (trainer.phase === 'asking' && isLetterKey(e.key)) {
        e.preventDefault();
        trainer.typeLetter(e.key);
      }
  }
}

function handleEditorKey(editor, e) {
  if (e.key === 'Escape') {
    if (editor.selectedId) editor.cancelSelection();
    else editor.close();
  } else if ((e.key === 'Delete' || e.key === 'Backspace') && editor.selectedId) {
    e.preventDefault();
    editor.clearLetter();
  } else if (isLetterKey(e.key) && editor.selectedId) {
    e.preventDefault();
    editor.setLetter(e.key);
  }
}

const isLetterKey = (key) => /^[a-z]$/i.test(key);

function isTypingInFormField(target) {
  return target.tagName === 'SELECT' || target.tagName === 'TEXTAREA' ||
    (target.tagName === 'INPUT' && target.type !== 'checkbox');
}
