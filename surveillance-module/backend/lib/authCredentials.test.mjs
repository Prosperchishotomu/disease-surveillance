import test from 'node:test';
import assert from 'node:assert/strict';

import { verifyCredentials } from './authCredentials.js';

test('recognizes admin password as an admin login', () => {
  const result = verifyCredentials({
    password: 'admin-secret',
    env: {
      ADMIN_PASSWORD: 'admin-secret',
      CHW_PASSCODE: '2026'
    }
  });

  assert.equal(result.authenticated, true);
  assert.equal(result.role, 'admin');
  assert.equal(result.credentialType, 'password');
});

test('recognizes CHW passcode as a user login', () => {
  const result = verifyCredentials({
    passcode: '2026',
    env: {
      ADMIN_PASSWORD: 'admin-secret',
      CHW_PASSCODE: '2026'
    }
  });

  assert.equal(result.authenticated, true);
  assert.equal(result.role, 'health_worker');
  assert.equal(result.credentialType, 'passcode');
});

test('rejects invalid credentials', () => {
  const result = verifyCredentials({
    passcode: 'wrong',
    password: 'wrong',
    env: {
      ADMIN_PASSWORD: 'admin-secret',
      CHW_PASSCODE: '2026'
    }
  });

  assert.equal(result.authenticated, false);
  assert.equal(result.code, 'INVALID_CREDENTIALS');
});
