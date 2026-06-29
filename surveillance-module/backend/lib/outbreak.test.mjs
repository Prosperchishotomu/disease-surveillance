import assert from 'node:assert/strict';
import { detectOutbreaks } from './outbreak.js';

const now = new Date('2026-06-25T12:00:00.000Z');

function makeCase(index, overrides = {}) {
  return {
    id: `case-${index}`,
    disease: 'Malaria',
    severity: index % 3 === 0 ? 'High' : 'Medium',
    region: 'Magunje Region',
    clinicName: 'Magunje District Hospital',
    symptoms: ['high_fever', 'chills', 'headache'],
    timestamp: new Date(now.getTime() - index * 24 * 60 * 60 * 1000).toISOString(),
    deleted: false,
    ...overrides
  };
}

assert.equal(detectOutbreaks(Array.from({ length: 7 }, (_, index) => makeCase(index)), now).length, 0);

const eightCaseAlerts = detectOutbreaks(Array.from({ length: 8 }, (_, index) => makeCase(index)), now);
assert.equal(eightCaseAlerts.length, 1);
assert.equal(eightCaseAlerts[0].caseCount, 8);
assert.equal(eightCaseAlerts[0].threshold, 8);
assert.equal(eightCaseAlerts[0].windowDays, 21);
assert.equal(eightCaseAlerts[0].clinicName, 'Magunje District Hospital');
assert.deepEqual(eightCaseAlerts[0].dominantSymptoms, ['chills', 'headache', 'high_fever']);

const oldCaseAlerts = detectOutbreaks(
  Array.from({ length: 8 }, (_, index) =>
    makeCase(index, {
      timestamp: new Date(now.getTime() - 22 * 24 * 60 * 60 * 1000).toISOString()
    })
  ),
  now
);
assert.equal(oldCaseAlerts.length, 0);

console.log('outbreak detection ok');
