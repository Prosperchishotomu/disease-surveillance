import assert from 'node:assert/strict';
import { getSymptomModel, normalizeSymptomInput } from './symptomModel.js';

const model = await getSymptomModel();

assert.ok(model.symptoms.length > 100, 'dataset symptoms should be loaded');
assert.ok(model.diseases.length > 30, 'dataset disease labels should be loaded');

const prediction = model.predict(['continuous_sneezing', 'shivering', 'chills']);

assert.equal(prediction.predictedDisease, 'Allergy');
assert.ok(prediction.confidence > 0);
assert.ok(prediction.topPredictions.length >= 3);

assert.equal(normalizeSymptomInput('feever', model.symptoms).matches[0].key, 'high_fever');
assert.equal(normalizeSymptomInput('headach', model.symptoms).matches[0].key, 'headache');
assert.equal(normalizeSymptomInput('stomack pain', model.symptoms).matches[0].key, 'stomach_pain');

const typoPrediction = model.predict(['feever', 'headach']);
assert.ok(typoPrediction.inputSymptoms.includes('high_fever'));
assert.ok(typoPrediction.corrections.some(item => item.original === 'feever'));

const metadata = model.getMetadata();
assert.equal(metadata.modelType, 'smoothed-naive-bayes-symptom-classifier');
assert.ok(metadata.validation.accuracy >= 0 && metadata.validation.accuracy <= 1);
assert.ok(metadata.overfittingControls.includes('Laplace smoothing'));

console.log('symptom model ok');
