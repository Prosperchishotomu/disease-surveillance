import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATASET_PATH = path.join(__dirname, '../../../dataset/Training.csv');
const TESTING_PATH = path.join(__dirname, '../../../dataset/Testing.csv');

let cachedModel = null;
let currentDatasetName = 'Training.csv';

const SYMPTOM_SYNONYMS = new Map([
  ['fever', 'high_fever'],
  ['feever', 'high_fever'],
  ['temperature', 'high_fever'],
  ['headach', 'headache'],
  ['head pain', 'headache'],
  ['stomack pain', 'stomach_pain'],
  ['stomach ache', 'stomach_pain'],
  ['tummy pain', 'stomach_pain'],
  ['belly pain', 'stomach_pain'],
  ['runny nose', 'runny_nose'],
  ['blocked nose', 'congestion'],
  ['short breath', 'breathlessness'],
  ['difficulty breathing', 'breathlessness'],
  ['throwing up', 'vomiting'],
  ['loose stool', 'diarrhoea'],
  ['watery stool', 'diarrhoea']
]);

function normalizeSymptom(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s_]/g, ' ')
    .replace(/\s+/g, '_');
}

function labelForSymptom(value) {
  return String(value || '')
    .trim()
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function normalizeRow(rawLine) {
  const values = rawLine.split(',');
  if (values.at(-1) === '') {
    values.pop();
  }
  return values;
}

function levenshtein(a, b) {
  const left = String(a || '');
  const right = String(b || '');
  const matrix = Array.from({ length: left.length + 1 }, (_, row) => [row]);

  for (let col = 1; col <= right.length; col += 1) {
    matrix[0][col] = col;
  }

  for (let row = 1; row <= left.length; row += 1) {
    for (let col = 1; col <= right.length; col += 1) {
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

function normalizeSymptomInput(value, symptoms = []) {
  const original = String(value || '').trim();
  const key = normalizeSymptom(original);
  const phrase = key.replace(/_/g, ' ');
  const synonymTarget = SYMPTOM_SYNONYMS.get(phrase) || SYMPTOM_SYNONYMS.get(key);
  const candidates = symptoms.map(symptom => ({
    ...symptom,
    compactKey: symptom.key.replace(/_/g, ''),
    compactLabel: normalizeSymptom(symptom.label).replace(/_/g, '')
  }));

  if (synonymTarget) {
    const symptom = candidates.find(item => item.key === synonymTarget);
    if (symptom) {
      return {
        original,
        normalized: symptom.key,
        corrected: symptom.key !== key,
        matches: [{ key: symptom.key, label: symptom.label, score: 1, method: 'synonym' }]
      };
    }
  }

  const exact = candidates.find(item => item.key === key || normalizeSymptom(item.label) === key);
  if (exact) {
    return {
      original,
      normalized: exact.key,
      corrected: exact.key !== key,
      matches: [{ key: exact.key, label: exact.label, score: 1, method: 'exact' }]
    };
  }

  const compact = key.replace(/_/g, '');
  const scored = candidates
    .map(symptom => {
      const distance = Math.min(
        levenshtein(compact, symptom.compactKey),
        levenshtein(compact, symptom.compactLabel)
      );
      const maxLength = Math.max(compact.length, symptom.compactKey.length, symptom.compactLabel.length, 1);
      const containsBoost = symptom.key.includes(key) || normalizeSymptom(symptom.label).includes(key) ? 0.12 : 0;
      return {
        key: symptom.key,
        label: symptom.label,
        score: Number(Math.max(0, 1 - distance / maxLength + containsBoost).toFixed(4)),
        method: 'fuzzy'
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  return {
    original,
    normalized: scored[0]?.score >= 0.62 ? scored[0].key : key,
    corrected: Boolean(scored[0] && scored[0].key !== key && scored[0].score >= 0.62),
    matches: scored
  };
}

function buildStats(rows, diseaseNames) {
  const diseaseStats = new Map();
  let totalRows = 0;

  for (const disease of diseaseNames) {
    diseaseStats.set(disease, {
      disease,
      rows: 0,
      symptomCounts: new Map()
    });
  }

  for (const row of rows) {
    const stats = diseaseStats.get(row.disease);
    if (!stats) continue;
    stats.rows += 1;
    totalRows += 1;

    for (const symptom of row.activeSymptoms) {
      stats.symptomCounts.set(symptom, (stats.symptomCounts.get(symptom) || 0) + 1);
    }
  }

  return { diseaseStats, totalRows };
}

function buildModel(csvText, testText = '', datasetPath = DATASET_PATH) {
  const lines = csvText
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean);

  const header = normalizeRow(lines[0]);
  const prognosisIndex = header.findIndex(column => normalizeSymptom(column) === 'prognosis');
  const labelIndex = prognosisIndex >= 0 ? prognosisIndex : header.length - 1;

  const featureColumns = header
    .map((column, index) => ({ index, key: normalizeSymptom(column), label: labelForSymptom(column) }))
    .filter(column => column.index !== labelIndex && column.key);

  const uniqueSymptoms = new Map();
  for (const column of featureColumns) {
    if (!uniqueSymptoms.has(column.key)) {
      uniqueSymptoms.set(column.key, { key: column.key, label: column.label });
    }
  }

  const parsedRows = [];

  for (const line of lines.slice(1)) {
    const values = normalizeRow(line);
    const disease = String(values[labelIndex] || '').trim();
    if (!disease) continue;

    const activeSymptoms = new Set();
    for (const column of featureColumns) {
      if (values[column.index] === '1') {
        activeSymptoms.add(column.key);
      }
    }

    parsedRows.push({ disease, activeSymptoms: [...activeSymptoms] });
  }

  const diseases = [...new Set(parsedRows.map(row => row.disease))].sort();
  const symptoms = [...uniqueSymptoms.values()].sort((a, b) => a.label.localeCompare(b.label));
  const trainRows = parsedRows.filter((_, index) => index % 5 !== 0);
  const validationRows = parsedRows.filter((_, index) => index % 5 === 0);
  const { diseaseStats, totalRows } = buildStats(trainRows, diseases);

  function scoreSymptoms(inputSymptoms) {
    const parsedInputs = (inputSymptoms || [])
      .map(symptom => normalizeSymptomInput(symptom, symptoms))
      .filter(result => result.original || result.normalized);
    const selectedSymptoms = [...new Set(parsedInputs.map(result => result.normalized).filter(Boolean))];
    if (selectedSymptoms.length === 0) {
      throw new Error('At least one symptom is required for prediction.');
    }

    const scored = [...diseaseStats.values()].map(stats => {
      let logScore = Math.log((stats.rows + 1) / (totalRows + diseases.length));
      const matchedSymptoms = [];

      for (const symptom of selectedSymptoms) {
        const count = stats.symptomCounts.get(symptom) || 0;
        const likelihood = (count + 1) / (stats.rows + 2);
        logScore += Math.log(likelihood);
        if (count > 0) {
          matchedSymptoms.push(symptom);
        }
      }

      return {
        disease: stats.disease,
        score: logScore,
        matchedSymptoms
      };
    }).sort((a, b) => b.score - a.score);

    const top = scored.slice(0, 5);
    const maxScore = top[0].score;
    const expScores = top.map(item => Math.exp(item.score - maxScore));
    const expTotal = expScores.reduce((sum, value) => sum + value, 0) || 1;

    const topPredictions = top.map((item, index) => ({
      disease: item.disease,
      confidence: Number((expScores[index] / expTotal).toFixed(4)),
      matchedSymptoms: item.matchedSymptoms
    }));

    return {
      predictedDisease: topPredictions[0].disease,
      confidence: topPredictions[0].confidence,
      inputSymptoms: selectedSymptoms,
      corrections: parsedInputs
        .filter(result => result.corrected)
        .map(result => ({
          original: result.original,
          normalized: result.normalized,
          matchedLabel: result.matches[0]?.label || labelForSymptom(result.normalized),
          score: result.matches[0]?.score || 0
        })),
      matchedSymptoms: topPredictions[0].matchedSymptoms,
      topPredictions
    };
  }

  function predict(inputSymptoms) {
    return scoreSymptoms(inputSymptoms);
  }

  const validationResults = validationRows.map(row => ({
    actual: row.disease,
    predicted: scoreSymptoms(row.activeSymptoms).predictedDisease
  }));
  const correctValidation = validationResults.filter(result => result.actual === result.predicted).length;
  const validation = {
    strategy: 'deterministic 80/20 row split',
    trainRows: trainRows.length,
    validationRows: validationRows.length,
    accuracy: Number((correctValidation / Math.max(validationRows.length, 1)).toFixed(4))
  };

  // Evaluate on Testing.csv if testText is supplied
  let testing = {
    accuracy: 0,
    macroPrecision: 0,
    macroRecall: 0,
    macroF1: 0,
    confusionMatrix: [],
    diseaseMetrics: {}
  };

  let testRows = [];
  if (testText) {
    const testLines = testText
      .split(/\r?\n/)
      .map(line => line.trim())
      .filter(Boolean);
    const testHeader = normalizeRow(testLines[0]);
    const testPrognosisIndex = testHeader.findIndex(column => normalizeSymptom(column) === 'prognosis');
    const testLabelIndex = testPrognosisIndex >= 0 ? testPrognosisIndex : testHeader.length - 1;

    const testFeatureColumns = testHeader
      .map((column, index) => ({ index, key: normalizeSymptom(column), label: labelForSymptom(column) }))
      .filter(column => column.index !== testLabelIndex && column.key);

    for (const line of testLines.slice(1)) {
      const values = normalizeRow(line);
      const disease = String(values[testLabelIndex] || '').trim();
      if (!disease) continue;

      const activeSymptoms = new Set();
      for (const column of testFeatureColumns) {
        if (values[column.index] === '1') {
          activeSymptoms.add(column.key);
        }
      }
      testRows.push({ disease, activeSymptoms: [...activeSymptoms] });
    }

    if (testRows.length > 0) {
      let tp = {};
      let fp = {};
      let fn = {};
      let testCorrect = 0;

      for (const d of diseases) {
        tp[d] = 0;
        fp[d] = 0;
        fn[d] = 0;
      }

      const confMatrixMap = new Map();

      for (const row of testRows) {
        const pred = scoreSymptoms(row.activeSymptoms).predictedDisease;
        const actual = row.disease;

        const key = `${actual}||${pred}`;
        confMatrixMap.set(key, (confMatrixMap.get(key) || 0) + 1);

        if (pred === actual) {
          testCorrect += 1;
          tp[actual] = (tp[actual] || 0) + 1;
        } else {
          fp[pred] = (fp[pred] || 0) + 1;
          fn[actual] = (fn[actual] || 0) + 1;
        }
      }

      testing.accuracy = Number((testCorrect / testRows.length).toFixed(4));

      let sumPrecision = 0;
      let sumRecall = 0;
      let sumF1 = 0;
      let countedDiseases = 0;

      for (const d of diseases) {
        const precisionVal = tp[d] + fp[d] > 0 ? tp[d] / (tp[d] + fp[d]) : 0;
        const recallVal = tp[d] + fn[d] > 0 ? tp[d] / (tp[d] + fn[d]) : 0;
        const f1Val = precisionVal + recallVal > 0 ? (2 * precisionVal * recallVal) / (precisionVal + recallVal) : 0;

        testing.diseaseMetrics[d] = {
          precision: Number(precisionVal.toFixed(4)),
          recall: Number(recallVal.toFixed(4)),
          f1: Number(f1Val.toFixed(4)),
          tp: tp[d],
          fp: fp[d],
          fn: fn[d]
        };

        sumPrecision += precisionVal;
        sumRecall += recallVal;
        sumF1 += f1Val;
        countedDiseases += 1;
      }

      testing.macroPrecision = Number((sumPrecision / Math.max(countedDiseases, 1)).toFixed(4));
      testing.macroRecall = Number((sumRecall / Math.max(countedDiseases, 1)).toFixed(4));
      testing.macroF1 = Number((sumF1 / Math.max(countedDiseases, 1)).toFixed(4));

      testing.confusionMatrix = [];
      for (const actual of diseases) {
        for (const predicted of diseases) {
          const count = confMatrixMap.get(`${actual}||${predicted}`) || 0;
          if (count > 0 || actual === predicted) {
            testing.confusionMatrix.push({ actual, predicted, count });
          }
        }
      }
    }
  }

  // Calculate top predictors per disease
  const predictorWeights = {};
  for (const d of diseases) {
    const stats = diseaseStats.get(d);
    if (!stats) continue;
    const list = symptoms.map(symptom => {
      const count = stats.symptomCounts.get(symptom.key) || 0;
      const prob = (count + 1) / (stats.rows + 2);
      return { symptom: symptom.label, key: symptom.key, probability: Number(prob.toFixed(4)) };
    }).sort((a, b) => b.probability - a.probability).slice(0, 5);
    predictorWeights[d] = list;
  }

  function getMetadata() {
    return {
      modelType: 'smoothed-naive-bayes-symptom-classifier',
      datasetPath,
      rowCount: parsedRows.length,
      trainRows: trainRows.length,
      symptomCount: symptoms.length,
      diseaseCount: diseases.length,
      diseases,
      validation,
      testing,
      predictorWeights,
      overfittingControls: [
        'Laplace smoothing',
        'Deterministic train/validation split',
        'Top-5 probability output instead of hard single-label certainty',
        'No patient identifiers used as model features'
      ]
    };
  }

  function getParameters() {
    const priors = {};
    const likelihoods = {};

    for (const d of diseases) {
      const stats = diseaseStats.get(d);
      if (!stats) continue;
      priors[d] = Number(((stats.rows + 1) / (totalRows + diseases.length)).toFixed(6));

      likelihoods[d] = {};
      for (const symptom of symptoms) {
        const count = stats.symptomCounts.get(symptom.key) || 0;
        likelihoods[d][symptom.key] = Number(((count + 1) / (stats.rows + 2)).toFixed(6));
      }
    }

    return {
      diseases,
      symptoms,
      priors,
      likelihoods,
      totalRows,
      diseaseCount: diseases.length
    };
  }

  return {
    datasetPath,
    rowCount: parsedRows.length,
    trainRows: trainRows.length,
    symptoms,
    diseases,
    validation,
    testing,
    getMetadata,
    getParameters,
    predict
  };
}

async function getSymptomModel(datasetName = 'Training.csv', forceRetrain = false) {
  if (!cachedModel || forceRetrain || currentDatasetName !== datasetName) {
    const currentDir = path.dirname(fileURLToPath(import.meta.url));
    const trainPath = path.join(currentDir, '../../../dataset', datasetName);
    const testPath = path.join(currentDir, '../../../dataset/Testing.csv');

    const trainText = await fs.promises.readFile(trainPath, 'utf-8');
    let testText = '';
    try {
      testText = await fs.promises.readFile(testPath, 'utf-8');
    } catch (err) {
      console.warn('[WARN] Testing.csv not loaded:', err.message);
    }

    cachedModel = buildModel(trainText, testText, trainPath);
    currentDatasetName = datasetName;
  }
  return cachedModel;
}

export {
  DATASET_PATH,
  TESTING_PATH,
  buildModel,
  getSymptomModel,
  labelForSymptom,
  normalizeSymptom,
  normalizeSymptomInput
};
