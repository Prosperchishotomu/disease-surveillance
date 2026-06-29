import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(join(here, '../styles/pages.css'), 'utf8');
const logCase = readFileSync(join(here, 'LogCasePage.jsx'), 'utf8');
const login = readFileSync(join(here, 'LoginPage.jsx'), 'utf8');

assert.match(css, /\.log-case-page\s+\.form-actions\s*{[^}]*position:\s*sticky/s);
assert.match(css, /\.log-case-page\s+\.form-actions\s*{[^}]*bottom:\s*var\(--spacing-md\)/s);
assert.match(logCase, /className="form-actions case-action-dock"/);

assert.match(login, /className="login-shell"/);
assert.match(login, /className="login-hero-panel"/);
assert.match(login, /className="login-command-panel"/);
assert.match(css, /\.login-shell\s*{/);
assert.match(css, /\.login-command-panel\s*{/);

console.log('ui polish structure ok');
