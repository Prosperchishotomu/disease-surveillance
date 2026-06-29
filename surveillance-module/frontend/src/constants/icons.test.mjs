import assert from 'node:assert/strict';
import { ICONS } from './icons.js';

const sidebarIconKeys = [
  'dashboard',
  'logCase',
  'cases',
  'regions',
  'diseases',
  'model',
  'settings',
  'logout'
];

for (const key of sidebarIconKeys) {
  assert.equal(typeof ICONS[key], 'string', `${key} icon should be a string`);
  assert.equal(ICONS[key].length <= 2, true, `${key} icon should render as a compact glyph`);
  assert.equal(/[A-Z]{2,}/.test(ICONS[key]), false, `${key} icon should not be a text fallback`);
}

console.log('icon constants use compact visual glyphs');
