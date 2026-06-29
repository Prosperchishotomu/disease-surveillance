import assert from 'node:assert/strict';
import { ChartJS } from './chartSetup.js';

assert.doesNotThrow(() => ChartJS.registry.getController('bar'));
assert.doesNotThrow(() => ChartJS.registry.getController('doughnut'));
assert.doesNotThrow(() => ChartJS.registry.getController('radar'));

console.log('chart controllers registered ok');
