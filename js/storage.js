/** localStorage persistence for stats, buffers and settings. */
import { STORAGE_KEYS, DEFAULT_BUFFERS, DEFAULT_SETTINGS } from './config.js';
import { CORNER_POSITIONS, EDGE_POSITIONS } from './stickers.js';
import { emptyStats } from './stats.js';

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;   // missing, corrupt, or storage blocked
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or blocked (e.g. private mode): keep working without saving.
  }
}

export function loadStats() {
  const stats = read(STORAGE_KEYS.stats);
  const valid = stats && typeof stats.stickers === 'object' && Array.isArray(stats.sessions);
  return valid ? stats : emptyStats();
}

export function saveStats(stats) {
  write(STORAGE_KEYS.stats, stats);
}

export function loadBuffers() {
  const saved = read(STORAGE_KEYS.buffers) || {};
  const pick = (value, allowed, fallback) =>
    value === 'none' || allowed.includes(value) ? value : fallback;
  return {
    corner: pick(saved.corner, CORNER_POSITIONS, DEFAULT_BUFFERS.corner),
    edge: pick(saved.edge, EDGE_POSITIONS, DEFAULT_BUFFERS.edge),
  };
}

export function saveBuffers(buffers) {
  write(STORAGE_KEYS.buffers, buffers);
}

export function loadSettings() {
  const settings = { ...DEFAULT_SETTINGS, ...(read(STORAGE_KEYS.settings) || {}) };
  if (settings.showLetterPad === null) {
    settings.showLetterPad = window.matchMedia('(pointer: coarse)').matches;
  }
  return settings;
}

export function saveSettings(settings) {
  write(STORAGE_KEYS.settings, settings);
}

/** The scheme edited in the browser, or null when js/scheme.js is in use. */
export function loadSchemeOverride() {
  const scheme = read(STORAGE_KEYS.scheme);
  return scheme && typeof scheme === 'object' && !Array.isArray(scheme) ? scheme : null;
}

export function saveSchemeOverride(scheme) {
  write(STORAGE_KEYS.scheme, scheme);
}

export function clearSchemeOverride() {
  try {
    localStorage.removeItem(STORAGE_KEYS.scheme);
  } catch {
    // storage blocked: nothing was saved anyway
  }
}
