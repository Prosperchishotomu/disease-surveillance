import assert from 'node:assert/strict';
import apiClient from './client.js';

assert.equal(apiClient.baseUrl, 'http://localhost:3000/api');

const responses = {
  'http://test.local/api/regions': {
    success: true,
    data: [{ id: 'HRC', stats: { totalCases: 4 } }]
  },
  'http://test.local/api/diseases': {
    success: true,
    data: [{ name: 'Malaria', totalCases: 9 }]
  },
  'http://test.local/api/diseases?region=Chitindiva&patient=abc': {
    success: true,
    data: [{ name: 'Typhoid', totalCases: 1 }]
  },
  'http://test.local/api/cases?page=1&limit=20&sortBy=timestamp&sortOrder=desc': {
    success: true,
    data: [{ id: 'case-1' }],
    pagination: {
      total: 1,
      page: 1,
      limit: 20,
      totalPages: 1,
      hasNext: false,
      hasPrev: false
    }
  },
  'http://test.local/api/symptoms': {
    success: true,
    data: [{ key: 'chills', label: 'Chills' }]
  },
  'http://test.local/api/symptoms?q=feever': {
    success: true,
    data: [{ key: 'high_fever', label: 'High Fever', score: 1 }]
  },
  'http://test.local/api/model/metadata': {
    success: true,
    data: { modelType: 'smoothed-naive-bayes-symptom-classifier', validation: { accuracy: 0.95 } }
  },
  'http://test.local/api/facilities': {
    success: true,
    data: [{ id: 'CHT', name: 'Chitindiva Clinic' }]
  },
  'http://test.local/api/facilities/nearby?lat=-16.42&lng=29.81&limit=2': {
    success: true,
    data: [{ id: 'CHT', name: 'Chitindiva Clinic', distanceKm: 0 }],
    meta: { nearestFacility: { id: 'CHT' } }
  }
};

let lastRequest = null;
globalThis.fetch = async (url, options = {}) => {
  lastRequest = { url, options };

  if (url === 'http://test.local/api/predict') {
    return {
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      json: async () => ({
        success: true,
        data: { predictedDisease: 'Malaria', confidence: 0.91 },
        caseLog: { meta: { nearestFacility: 'Chitindiva Clinic', distanceKm: 1.2 } }
      })
    };
  }

  return {
    ok: true,
    status: 200,
    headers: {
      get: () => 'application/json'
    },
    json: async () => responses[url]
  };
};

const api = new apiClient.constructor('http://test.local/api');

assert.deepEqual(await api.getRegions(), responses['http://test.local/api/regions'].data);
assert.deepEqual(await api.getDiseases(), responses['http://test.local/api/diseases'].data);
assert.deepEqual(await api.getDiseases({ region: 'Chitindiva', patient: 'abc' }), responses['http://test.local/api/diseases?region=Chitindiva&patient=abc'].data);

const cases = await api.getCases({
  page: 1,
  limit: 20,
  sortBy: 'timestamp',
  sortOrder: 'desc'
});

assert.equal(cases.data.length, 1);
assert.equal(cases.pagination.currentPage, 1);
assert.equal(cases.pagination.pages, 1);
assert.equal(cases.pagination.total, 1);
assert.deepEqual(await api.getSymptoms(), responses['http://test.local/api/symptoms'].data);
assert.deepEqual(await api.getSymptoms('feever'), responses['http://test.local/api/symptoms?q=feever'].data);
assert.equal((await api.getModel()).modelType, 'smoothed-naive-bayes-symptom-classifier');
assert.deepEqual(await api.getFacilities(), responses['http://test.local/api/facilities'].data);
assert.equal((await api.getNearbyFacilities(-16.42, 29.81, 2)).data[0].id, 'CHT');

const prediction = await api.predictDisease({
  symptoms: ['chills', 'high_fever'],
  severity: 'High',
  lat: -16.42,
  lng: 29.81
});

assert.equal(prediction.data.predictedDisease, 'Malaria');
assert.equal(JSON.parse(lastRequest.options.body).userLocation.latitude, -16.42);

console.log('api client normalization ok');
