/**
 * Keyboard shortcuts:
 *   A–Z        type a letter (sticker → letter mode)
 *   Backspace  erase the typed letter
 *   Enter      start a session / submit / next question
 *   Space      next question
 *   Escape     end the session
 */
export function attachKeyboard(trainer) {
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || isTypingInFormField(e.target)) return;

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
        if (trainer.phase === 'asking' && /^[a-z]$/i.test(e.key)) {
          e.preventDefault();
          trainer.typeLetter(e.key);
        }
    }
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

function isTypingInFormField(target) {
  return target.tagName === 'SELECT' || (target.tagName === 'INPUT' && target.type !== 'checkbox');
}
