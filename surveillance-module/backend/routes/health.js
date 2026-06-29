
import express from 'express';
import { readAll, DB_PATH } from '../lib/db.js';

const router = express.Router();

async function healthRoute(req, res) {
  try {
    const records = await readAll();
    
    res.status(200).json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime()),
      database: {
        recordCount: records.length,
        filePath: DB_PATH
      },
      version: '1.0.0'
    });
  } catch (err) {
    res.status(500).json({
      error: 'Internal server error',
      message: err.message || 'Failed to check system health'
    });
  }
}

router.get('/', healthRoute);
export default router;
