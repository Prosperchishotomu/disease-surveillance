/**
 * Alerts Route
 * GET /api/alerts - Dedicated outbreak alerts endpoint
 */

import express from 'express';
import { readAll } from '../lib/db.js';
import { detectOutbreaks } from '../lib/outbreak.js';

const router = express.Router();

async function getAlerts(req, res) {
  try {
    const now = new Date();
    const records = (await readAll()).filter(r => !r.deleted);
    const alerts = detectOutbreaks(records, now);

    // Optional level filter
    const level = req.query.level;
    let filteredAlerts = alerts;
    if (level && ['CRITICAL', 'WARNING'].includes(level)) {
      filteredAlerts = alerts.filter(a => a.level === level);
    }

    res.status(200).json({
      success: true,
      generatedAt: now.toISOString(),
      total: filteredAlerts.length,
      data: filteredAlerts
    });
  } catch (err) {
    console.error('GET /api/alerts error:', err);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
}

router.get('/', getAlerts);
export default router;
