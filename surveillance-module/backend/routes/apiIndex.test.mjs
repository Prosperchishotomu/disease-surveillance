import assert from 'node:assert/strict';
import { test } from 'node:test';
import express from 'express';
import apiIndexRoute from './apiIndex.js';

test('GET /api returns service index instead of Express fallback text', async () => {
  const app = express();
  app.use('/api', apiIndexRoute);

  const server = app.listen(0);
  await new Promise(resolve => server.once('listening', resolve));

  try {
    const { port } = server.address();
    const response = await fetch(`http://127.0.0.1:${port}/api`);
    const data = await response.json();

    assert.equal(response.status, 200);
    assert.equal(data.status, 'ok');
    assert.equal(data.service, 'Rural Health AI Disease Surveillance API');
    assert.equal(data.endpoints.health, '/api/health');
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
