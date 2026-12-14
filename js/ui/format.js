/** Small text helpers shared by the UI modules. */

export function escapeHtml(text) {
  return String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

/** "83%" or "–" when there is nothing to divide. */
export function percent(part, whole) {
  return whole ? `${Math.round((100 * part) / whole)}%` : '–';
}

/** "1.23 s" */
export function formatSeconds(ms, unit = ' s') {
  return `${(ms / 1000).toFixed(2)}${unit}`;
}

/** "14.12 09:05" (day.month hours:minutes) */
export function formatShortDate(timestamp) {
  const d = new Date(timestamp);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getDate()}.${d.getMonth() + 1} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
