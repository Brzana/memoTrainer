/** Side-panel statistics: this session, weakest stickers, session history. */
import { els } from './elements.js';
import { escapeHtml, percent, formatSeconds, formatShortDate } from './format.js';
import { COLORS } from '../config.js';
import { letterOf } from '../stickers.js';
import { weakestStickers, allTimeTotals } from '../stats.js';

const HISTORY_ROWS_SHOWN = 30;

export function renderStatsPanel(store, session) {
  renderSessionSummary(session);
  renderWeakest(store);
  renderHistory(store.stats.sessions);

  const totals = allTimeTotals(store.stats);
  els.totals.textContent = totals.answered
    ? `All time: ${totals.answered} answers, ${percent(totals.correct, totals.answered)}`
    : '';
}

function renderSessionSummary(session) {
  const hasAnswers = session?.answered > 0;
  els.sessionAnswered.textContent = session?.answered ?? 0;
  els.sessionAccuracy.textContent = hasAnswers ? percent(session.correct, session.answered) : '–';
  els.sessionTime.textContent = hasAnswers ? formatSeconds(session.totalMs / session.answered, 's') : '–';
}

function renderWeakest(store) {
  const rows = weakestStickers(store.stats, store.buffers, store.settings.weakestSortBy);
  if (!rows.length) {
    els.weakestTable.innerHTML = '<div class="empty">No answers yet.</div>';
    return;
  }
  const body = rows.map(({ sticker, attempts, accuracy, avgMs }) => `
    <tr>
      <td><span class="letter">${escapeHtml(letterOf(sticker, store.scheme) ?? '?')}</span></td>
      <td><span class="swatch" style="background:${COLORS[sticker.face].hex}"></span>${sticker.piece} ${sticker.type} · ${sticker.face}</td>
      <td class="num">${attempts}</td>
      <td class="num">${Math.round(accuracy * 100)}%</td>
      <td class="num">${formatSeconds(avgMs, '')}</td>
    </tr>`).join('');
  els.weakestTable.innerHTML = `
    <table>
      <tr><th></th><th>Sticker</th><th class="num">Tries</th><th class="num">Acc</th><th class="num">Avg s</th></tr>
      ${body}
    </table>`;
}

function renderHistory(sessions) {
  if (!sessions.length) {
    els.history.innerHTML = '<div class="empty">Finished sessions appear here.</div>';
    return;
  }
  const rows = sessions.slice(-HISTORY_ROWS_SHOWN).reverse().map((s) => {
    const accuracy = s.correct / s.answered;
    const mode = (s.mode === 'recap' ? 'R ' : '') +
      (s.questionType === 'sticker-to-letter' ? 'S→L' : 'L→S') +
      { all: '', corner: ' C', edge: ' E' }[s.pieceFilter];
    const barColor = accuracy >= 0.9 ? 'var(--ok)' : accuracy >= 0.7 ? 'var(--warn)' : 'var(--bad)';
    return `
      <div class="history-row" title="${s.mode === 'recap' ? 'Recap, ' : ''}${s.correct}/${s.answered} correct, buffers ${escapeHtml(s.cornerBuffer)} / ${escapeHtml(s.edgeBuffer)}">
        <span class="muted">${formatShortDate(s.startedAt)}</span>
        <span class="muted">${mode}</span>
        <div class="bar"><i style="width:${Math.round(accuracy * 100)}%;background:${barColor}"></i></div>
        <span>${Math.round(accuracy * 100)}%</span>
        <span>${formatSeconds(s.totalMs / s.answered, 's')}</span>
      </div>`;
  }).join('');
  els.history.innerHTML = `<div class="history">${rows}</div>`;
}
