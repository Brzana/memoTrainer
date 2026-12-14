/** The bar under the cube: prompt, typed letter, feedback, buttons, letter pad. */
import { els } from './elements.js';
import { escapeHtml, percent } from './format.js';
import { letterOf } from '../stickers.js';

/** Re-renders the question bar and the HUD from the trainer's state. */
export function renderQuestionPanel(trainer, settings, scheme) {
  const { phase, session, target, typed, feedback } = trainer;
  const isLetterMode = trainer.questionType === 'sticker-to-letter';

  if (phase === 'idle') {
    els.prompt.textContent = 'Ready';
    els.promptDetail.textContent = 'Press Start or Enter. Drag to rotate; tap a sticker to see its letter.';
  } else if (isLetterMode) {
    els.prompt.textContent = 'Which letter?';
    els.promptDetail.textContent = phase === 'asking'
      ? `Pink sticker (${target.type}). ${settings.submitOnSingleLetter ? 'Type the letter.' : 'Type the letter, then Enter.'}`
      : 'Space / Enter: next';
  } else {
    els.prompt.innerHTML =
      `<span class="kind">${target.type}</span><span class="big">${escapeHtml(letterOf(target, scheme))}</span>`;
    els.promptDetail.textContent = phase === 'asking' ? 'Tap that sticker on the cube.' : 'Space / Enter or tap: next';
  }

  renderAnswerBox(phase, isLetterMode, typed, feedback.tone);

  els.feedbackTitle.textContent = feedback.title;
  els.feedbackTitle.className = feedback.tone;
  els.feedbackDetail.textContent = feedback.detail;

  els.startButton.disabled = !!session;
  els.endButton.disabled = !session;
  els.nextButton.disabled = phase !== 'feedback';
  els.letterPad.hidden = !(settings.showLetterPad && isLetterMode);

  els.hud.textContent = session
    ? (session.mode === 'recap' ? 'Recap  ·  ' : '') +
      `Q ${session.answered + (phase === 'asking' ? 1 : 0)}${session.length ? ' / ' + session.length : ''}` +
      `  ·  ${percent(session.correct, session.answered)}`
    : '';
}

function renderAnswerBox(phase, isLetterMode, typed, tone) {
  const box = els.answerBox;
  box.hidden = phase === 'idle' || !isLetterMode;
  box.textContent = typed || '_';
  box.className = phase === 'feedback' ? tone : '';
}

/** Green or red glow around the cube after an answer. */
export function flashStage(correct) {
  const stage = els.stage;
  stage.classList.remove('flash-ok', 'flash-bad');
  void stage.offsetWidth;   // force a reflow so the CSS animation restarts
  stage.classList.add(correct ? 'flash-ok' : 'flash-bad');
}

/** On-screen letter buttons, plus erase and enter, for phones. */
export function buildLetterPad(letters, trainer) {
  const button = (label, onClick) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.addEventListener('click', onClick);
    return b;
  };

  els.letterPad.replaceChildren(
    ...letters.map((letter) => button(letter, () => trainer.typeLetter(letter))),
    button('⌫', () => trainer.eraseLetter()),
    button('⏎', () => (trainer.phase === 'feedback' ? trainer.next() : trainer.submitTyped())),
  );
}
