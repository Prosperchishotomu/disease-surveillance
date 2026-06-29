import assert from 'node:assert/strict';
import { sessionToUser } from './authSession.js';

const restored = sessionToUser({
  authenticated: true,
  role: 'health_worker',
  user: {
    id: 'chw-default',
    name: 'CHW Agent',
    role: 'health_worker'
  },
  sessionStarted: '2026-06-25T10:00:00.000Z',
  id: 'session_1782334607403'
});

assert.equal(restored.id, 'chw-default');
assert.equal(restored.role, 'health_worker');
assert.equal(restored.sessionStarted, '2026-06-25T10:00:00.000Z');

const fallback = sessionToUser({
  authenticated: true,
  role: 'health_worker',
  sessionStarted: '2026-06-25T10:00:00.000Z',
  id: 'session_1782334607403'
});

assert.equal(fallback.id, 'session_1782334607403');

console.log('auth session normalization ok');
