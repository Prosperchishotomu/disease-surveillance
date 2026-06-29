import express from 'express';
import { getAlertConfig, saveAlertConfig } from '../lib/config.js';

const router = express.Router();

/**
 * GET /api/config/thresholds
 */
router.get('/thresholds', (req, res) => {
  try {
    const config = getAlertConfig();
    res.status(200).json({
      success: true,
      data: config
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: 'Failed to retrieve configuration: ' + err.message
    });
  }
});

/**
 * POST /api/config/thresholds
 */
router.post('/thresholds', (req, res) => {
  try {
    const { warningThreshold, criticalThreshold, windowDays } = req.body;

    const wT = parseInt(warningThreshold);
    const cT = parseInt(criticalThreshold);
    const wD = parseInt(windowDays);

    if (isNaN(wT) || wT < 1 || isNaN(cT) || cT < wT || isNaN(wD) || wD < 1) {
      return res.status(400).json({
        success: false,
        error: 'Invalid values. Thresholds must be integers. Critical must be >= Warning, and window days >= 1.'
      });
    }

    const nextConfig = {
      warningThreshold: wT,
      criticalThreshold: cT,
      windowDays: wD
    };

    saveAlertConfig(nextConfig);

    res.status(200).json({
      success: true,
      message: 'Configuration updated successfully',
      data: nextConfig
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

export default router;
