import express from 'express';
import { getSymptomModel } from '../lib/symptomModel.js';

const router = express.Router();

/**
 * POST /api/model/train
 * Trigger re-training of the symptom prediction model.
 */
router.post('/train', async (req, res) => {
  try {
    const { datasetName } = req.body;
    const name = datasetName || 'Training.csv';

    if (!['Training.csv', 'Training_Augmented.csv'].includes(name)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid dataset selection. Choose Training.csv or Training_Augmented.csv'
      });
    }

    // Force retrain
    const model = await getSymptomModel(name, true);
    const metadata = model.getMetadata();

    res.status(200).json({
      success: true,
      message: `Model successfully trained on ${name}`,
      metadata
    });
  } catch (err) {
    console.error('Failed to train model:', err);
    res.status(500).json({
      success: false,
      error: 'Failed to train model: ' + err.message
    });
  }
});

/**
 * GET /api/model/parameters
 * Returns all likelihood weights and prior counts to enable local client-side offline prediction.
 */
router.get('/parameters', async (req, res) => {
  try {
    const model = await getSymptomModel();
    const params = model.getParameters();

    res.setHeader('Cache-Control', 'public, max-age=600');
    res.status(200).json({
      success: true,
      data: params
    });
  } catch (err) {
    console.error('Failed to export parameters:', err);
    res.status(500).json({
      success: false,
      error: 'Failed to export model parameters: ' + err.message
    });
  }
});

/**
 * GET /api/model/metadata
 * Return current model evaluation and validation statistics.
 */
router.get('/metadata', async (req, res) => {
  try {
    const model = await getSymptomModel();
    res.status(200).json({
      success: true,
      data: model.getMetadata()
    });
  } catch (err) {
    console.error('Failed to get metadata:', err);
    res.status(500).json({
      success: false,
      error: 'Failed to get metadata: ' + err.message
    });
  }
});

router.get('/info', async (req, res) => {
  try {
    const model = await getSymptomModel();
    const metadata = model.getMetadata();
    res.status(200).json({
      ...metadata,
      success: true,
      data: metadata
    });
  } catch (err) {
    console.error('Failed to get model info:', err);
    res.status(500).json({
      success: false,
      error: 'Failed to get model info: ' + err.message
    });
  }
});

export default router;
