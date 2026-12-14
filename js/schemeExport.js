/**
 * Turns a scheme back into the source text of the SCHEME block in js/scheme.js,
 * so a scheme edited in the browser can be pasted into the file.
 */
import { letterOf } from './stickers.js';

/**
 * Sticker order per face, as listed in js/scheme.js: reading the face clockwise
 * from its top-left sticker (Speffz order). Every corner and edge sticker
 * appears exactly once.
 */
export const SCHEME_LAYOUT = {
  corner: {
    U: ['UBL', 'UBR', 'UFR', 'UFL'],
    L: ['UBL', 'UFL', 'DFL', 'DBL'],
    F: ['UFL', 'UFR', 'DFR', 'DFL'],
    R: ['UFR', 'UBR', 'DBR', 'DFR'],
    B: ['UBR', 'UBL', 'DBL', 'DBR'],
    D: ['DFL', 'DFR', 'DBR', 'DBL'],
  },
  edge: {
    U: ['UB', 'UR', 'UF', 'UL'],
    L: ['UL', 'FL', 'DL', 'BL'],
    F: ['UF', 'FR', 'DF', 'FL'],
    R: ['UR', 'BR', 'DR', 'FR'],
    B: ['UB', 'BL', 'DB', 'BR'],
    D: ['DF', 'DR', 'DB', 'DL'],
  },
};

/** Source text for `export const SCHEME = { ... };`. Missing letters become "". */
export function schemeToSource(scheme) {
  const lines = ['export const SCHEME = {'];
  for (const [type, faces] of Object.entries(SCHEME_LAYOUT)) {
    lines.push(`  // ---- ${type === 'corner' ? 'Corners' : 'Edges'} ----`);
    for (const [face, pieces] of Object.entries(faces)) {
      lines.push(`  // ${face} face`);
      for (const piece of pieces) {
        const id = `${piece}-${type}-${face}`;
        const letter = letterOf({ id }, scheme) ?? '';
        lines.push(`  "${id}": "${letter}",`);
      }
    }
    lines.push('');
  }
  lines.pop();   // no blank line before the closing brace
  lines.push('};');
  return lines.join('\n');
}
