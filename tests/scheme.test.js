// Checks the scheme you keep in js/scheme.js (not the Speffz fixture).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCHEME } from '../js/scheme.js';
import { validateScheme } from '../js/validation.js';

test('js/scheme.js is a valid scheme', () => {
  assert.deepEqual(validateScheme(SCHEME), []);
});
