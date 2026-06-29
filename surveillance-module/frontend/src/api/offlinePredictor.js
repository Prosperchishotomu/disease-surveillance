/**
 * offlinePredictor.js - Client-side Naive Bayes symptom predictor
 * Uses model parameters cached from /api/model/parameters to predict
 * diseases entirely offline without a backend connection.
 */

import { getCachedModelParams } from './offlineDb.js';

/**
 * Normalize a symptom string (mirrors backend logic).
 */
function normalizeSymptom(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s_]/g, ' ')
    .replace(/\s+/g, '_');
}

/**
 * Levenshtein distance for fuzzy matching.
 */
function levenshtein(a, b) {
  const left = String(a || '');
  const right = String(b || '');
  const matrix = Array.from({ length: left.length + 1 }, (_, row) => [row]);
  for (let col = 1; col <= right.length; col++) matrix[0][col] = col;
  for (let row = 1; row <= left.length; row++) {
    for (let col = 1; col <= right.length; col++) {
      const cost = left[row - 1] === right[col - 1] ? 0 : 1;
      matrix[row][col] = Math.min(
        matrix[row - 1][col] + 1,
        matrix[row][col - 1] + 1,
        matrix[row - 1][col - 1] + cost
      );
    }
  }
  return matrix[left.length][right.length];
}

/**
 * Fuzzy-match an input symptom to the closest known symptom key.
 */
function matchSymptom(input, symptoms) {
  const key = normalizeSymptom(input);
  const compact = key.replace(/_/g, '');

  const SYNONYMS = {
    fever: 'high_fever', feever: 'high_fever', temperature: 'high_fever',
    headach: 'headache', 'head pain': 'headache',
    'stomack pain': 'stomach_pain', 'stomach ache': 'stomach_pain',
    'tummy pain': 'stomach_pain', 'belly pain': 'stomach_pain',
    'runny nose': 'runny_nose', 'blocked nose': 'congestion',
    'short breath': 'breathlessness', 'difficulty breathing': 'breathlessness',
    'throwing up': 'vomiting', 'loose stool': 'diarrhoea', 'watery stool': 'diarrhoea'
  };

  const phrase = key.replace(/_/g, ' ');
  if (SYNONYMS[phrase]) return SYNONYMS[phrase];
  if (SYNONYMS[key]) return SYNONYMS[key];

  const exact = symptoms.find(s => s.key === key);
  if (exact) return exact.key;

  const scored = symptoms.map(s => {
    const compactKey = s.key.replace(/_/g, '');
    const dist = levenshtein(compact, compactKey);
    const maxLen = Math.max(compact.length, compactKey.length, 1);
    return { key: s.key, score: 1 - dist / maxLen };
  }).sort((a, b) => b.score - a.score);

  return scored[0]?.score >= 0.62 ? scored[0].key : key;
}

/**
 * Predict disease from symptoms using cached model parameters.
 * Falls back to null if no parameters are cached.
 *
 * @param {string[]} inputSymptoms - Array of symptom strings
 * @returns {Promise<Object|null>} Prediction result or null
 */
export async function predictOffline(inputSymptoms) {
  const params = await getCachedModelParams();
  if (!params || !params.priors || !params.likelihoods) {
    return null;
  }

  const { diseases, symptoms, priors, likelihoods } = params;
  if (!diseases?.length || !symptoms?.length) return null;

  // Resolve input symptoms
  const resolvedSymptoms = [...new Set(
    inputSymptoms.map(s => matchSymptom(s, symptoms)).filter(Boolean)
  )];

  if (resolvedSymptoms.length === 0) return null;

  // Score each disease via log-sum Naive Bayes
  const scored = diseases.map(disease => {
    const prior = priors[disease] || 1e-9;
    const diseaseProbs = likelihoods[disease] || {};
    let logScore = Math.log(prior);
    const matchedSymptoms = [];

    for (const symptomKey of resolvedSymptoms) {
      const prob = diseaseProbs[symptomKey] || 0.01;
      logScore += Math.log(prob);
      if ((diseaseProbs[symptomKey] || 0) > 0.1) {
        matchedSymptoms.push(symptomKey);
      }
    }

    return { disease, score: logScore, matchedSymptoms };
  }).sort((a, b) => b.score - a.score);

  // Softmax top-5
  const top = scored.slice(0, 5);
  const maxScore = top[0].score;
  const expScores = top.map(item => Math.exp(item.score - maxScore));
  const expTotal = expScores.reduce((sum, v) => sum + v, 0) || 1;

  const topPredictions = top.map((item, i) => ({
    disease: item.disease,
    confidence: Number((expScores[i] / expTotal).toFixed(4)),
    matchedSymptoms: item.matchedSymptoms
  }));

  return {
    predictedDisease: topPredictions[0].disease,
    confidence: topPredictions[0].confidence,
    inputSymptoms: resolvedSymptoms,
    matchedSymptoms: topPredictions[0].matchedSymptoms,
    topPredictions,
    isOffline: true
  };
}

/**
 * Check if offline prediction is available (parameters are cached).
 * @returns {Promise<boolean>}
 */
export async function isOfflinePredictionAvailable() {
  const params = await getCachedModelParams();
  return Boolean(params?.priors && params?.likelihoods);
}
