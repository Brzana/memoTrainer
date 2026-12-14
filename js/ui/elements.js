/** Every DOM element the app touches, looked up once. Ids live in index.html. */
const byId = (id) => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`index.html is missing #${id}`);
  return el;
};

export const els = {
  schemeWarning: byId('scheme-warning'),

  // Stage (3D view)
  stage: byId('stage'),
  hud: byId('hud'),
  stageMessage: byId('stage-message'),

  // Question bar
  questionBar: byId('question-bar'),
  prompt: byId('prompt'),
  promptDetail: byId('prompt-detail'),
  answerBox: byId('answer-box'),
  feedbackTitle: byId('feedback-title'),
  feedbackDetail: byId('feedback-detail'),
  startButton: byId('start-button'),
  nextButton: byId('next-button'),
  endButton: byId('end-button'),
  letterPad: byId('letter-pad'),

  // Scheme editor bar (replaces the question bar while editing)
  editorBar: byId('editor-bar'),
  editorTitle: byId('editor-title'),
  editorMessage: byId('editor-message'),
  editorInput: byId('editor-input'),
  editorIssues: byId('editor-issues'),
  editorDoneButton: byId('editor-done-button'),
  editorClearButton: byId('editor-clear-button'),
  editorCancelButton: byId('editor-cancel-button'),
  editorCopyButton: byId('editor-copy-button'),
  editorResetButton: byId('editor-reset-button'),
  exportDialog: byId('export-dialog'),
  exportText: byId('export-text'),
  exportCloseButton: byId('export-close-button'),

  // Letter scheme card
  schemeStatus: byId('scheme-status'),
  editSchemeButton: byId('edit-scheme-button'),

  // Settings
  settingInputs: document.querySelectorAll('[data-setting]'),
  lockedDuringSession: document.querySelectorAll('[data-locked-during-session]'),
  lockNote: byId('lock-note'),
  sessionLengthRow: byId('session-length-row'),
  focusWeakRow: byId('focus-weak-row'),
  recapNote: byId('recap-note'),
  cornerBuffer: byId('corner-buffer'),
  edgeBuffer: byId('edge-buffer'),
  poolInfo: byId('pool-info'),

  // Statistics
  sessionAnswered: byId('session-answered'),
  sessionAccuracy: byId('session-accuracy'),
  sessionTime: byId('session-time'),
  weakestTable: byId('weakest-table'),
  history: byId('history'),
  totals: byId('totals'),
  resetButton: byId('reset-button'),
};
