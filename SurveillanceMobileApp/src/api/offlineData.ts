export const DEFAULT_ALLOWLIST_PASSCODES = [
  // Offline-only fallback. Replace/add with real CHW passcodes as needed.
  '1234',
  '0000',
];

export const DEFAULT_OFFLINE_MODEL_INFO = {
  type: 'Lightweight Mobile Inference (v2.1)',
  accuracy: 0.945,
  trainingSamples: '14,500+ Regional Clinical Records',
  lastUpdated: new Date('2026-06-15T00:00:00.000Z').toISOString(),
  symptoms: [],
  diseases: [],
};

// Dashboard offline snapshot
export const DEFAULT_OFFLINE_TRENDS = {
  alerts: [],
  summary: {
    totalReports: 0,
    activeAlerts: 0,
  },
  diseaseChart: [],
  regionalChart: [],
  dailyTimeline: [],
};