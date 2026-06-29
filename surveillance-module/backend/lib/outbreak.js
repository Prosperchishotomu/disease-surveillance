/**
 * Outbreak Detection Algorithm
 * Detects disease outbreaks based on case volume thresholds within time windows.
 */

import { getAlertConfig } from './config.js';

/**
 * Detects active outbreaks from case records.
 * 
 * @param {Array<Object>} records - Array of case records from database
 * @param {Date} now - Current date (defaults to new Date())
 * @returns {Array<Object>} Sorted array of outbreak alert objects
 */
function detectOutbreaks(records, now = new Date()) {
  const config = getAlertConfig();
  const OUTBREAK_THRESHOLD = config.warningThreshold || 3;
  const CRITICAL_THRESHOLD = config.criticalThreshold || 5;
  const WINDOW_DAYS = config.windowDays || 21;

  const windowStart = new Date(now.getTime() - WINDOW_DAYS * 24 * 60 * 60 * 1000);
  const alerts = [];
  const groupedCases = {};

  for (const record of records) {
    if (record.deleted) continue;

    const recordTime = new Date(record.timestamp);
    if (recordTime < windowStart || recordTime > now) continue;

    const locationKey = record.clinicId || record.clinicName || record.region || 'Unknown location';
    const symptomKey = normalizeSymptomCluster(record.symptoms);
    const diseaseKey = String(record.disease || 'Unknown disease').trim().toLowerCase();
    const key = `${locationKey}||${diseaseKey}||${symptomKey}`;
    if (!groupedCases[key]) {
      groupedCases[key] = [];
    }
    groupedCases[key].push(record);
  }

  for (const key in groupedCases) {
    const cases = groupedCases[key];
    const highSeverityCount = cases.filter(record => record.severity === 'High').length;

    if (highSeverityCount < OUTBREAK_THRESHOLD) {
      continue;
    }

    const firstCase = cases[0];
    const region = firstCase.region || 'Unknown region';
    const disease = firstCase.disease || 'Unknown disease';
    const clinicName = cases[0].clinicName || region;
    const level = highSeverityCount >= CRITICAL_THRESHOLD ? 'CRITICAL' : 'WARNING';
    const dominantSymptoms = extractDominantSymptoms(cases);

    const timestamps = cases
      .map(c => new Date(c.timestamp).getTime())
      .sort((a, b) => a - b);
    const firstCaseTime = new Date(timestamps[0]);
    const lastCaseTime = new Date(timestamps[timestamps.length - 1]);

    const action = level === 'CRITICAL'
      ? `URGENT: ${cases.length} related ${disease} reports near ${clinicName} within ${WINDOW_DAYS} days. Dispatch rapid response staff, confirm diagnosis, prepare isolation capacity, and notify Hurungwe District Health Office.`
      : `Alert: ${cases.length} related ${disease} reports near ${clinicName} within ${WINDOW_DAYS} days. Increase surveillance, verify symptoms, and prepare diagnostic supplies.`;

    const timestamp = now.getTime();
    const regionSlug = region.toLowerCase().replace(/\s+/g, '-');
    const diseaseSlug = disease.toLowerCase().replace(/\s+/g, '-');
    const alertId = `${regionSlug}-${diseaseSlug}-${timestamp}`;

    alerts.push({
      id: alertId,
      level,
      region,
      clinicName,
      disease,
      count: cases.length,
      caseCount: cases.length,
      highSeverityCount,
      dominantSymptoms,
      threshold: OUTBREAK_THRESHOLD,
      windowDays: WINDOW_DAYS,
      firstCase: firstCaseTime.toISOString(),
      lastCase: lastCaseTime.toISOString(),
      action
    });
  }

  // Sort: CRITICAL first, then WARNING, then by count descending
  alerts.sort((a, b) => {
    if (a.level === 'CRITICAL' && b.level !== 'CRITICAL') return -1;
    if (a.level !== 'CRITICAL' && b.level === 'CRITICAL') return 1;
    return b.count - a.count;
  });

  return alerts;
}

function normalizeSymptomCluster(symptoms = []) {
  if (!Array.isArray(symptoms) || symptoms.length === 0) {
    return 'unspecified-symptoms';
  }

  return [...new Set(symptoms.map(normalizeToken).filter(Boolean))]
    .sort()
    .slice(0, 5)
    .join('+') || 'unspecified-symptoms';
}

function normalizeToken(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function extractDominantSymptoms(cases) {
  const counts = new Map();
  for (const item of cases) {
    for (const symptom of item.symptoms || []) {
      const key = normalizeToken(symptom);
      if (key) {
        counts.set(key, (counts.get(key) || 0) + 1);
      }
    }
  }

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 6)
    .map(([symptom]) => symptom);
}

export {
  detectOutbreaks
};
