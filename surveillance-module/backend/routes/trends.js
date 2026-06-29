import express from 'express';
import { readAll } from '../lib/db.js';
import { detectOutbreaks } from '../lib/outbreak.js';

const router = express.Router();

function groupCounts(records, field) {
  const counts = {};
  records.forEach((record) => {
    counts[record[field]] = (counts[record[field]] || 0) + 1;
  });
  return Object.entries(counts)
    .map(([name, count]) => ({ [field === 'disease' ? 'disease' : 'region']: name, count }))
    .sort((a, b) => b.count - a.count);
}

function buildDailyTimeline(records, windowDays = 7, now = new Date()) {
  const dayCounts = {};
  const days = [];
  for (let i = windowDays - 1; i >= 0; i--) {
    const day = new Date(now);
    day.setDate(now.getDate() - i);
    const key = day.toISOString().slice(0, 10);
    dayCounts[key] = 0;
    days.push(key);
  }

  records.forEach((record) => {
    const key = String(record.timestamp || '').slice(0, 10);
    if (Object.prototype.hasOwnProperty.call(dayCounts, key)) {
      dayCounts[key]++;
    }
  });

  return days.map((date) => ({ date, count: dayCounts[date] }));
}

/**
 * GET /api/trends
 * Returns aggregated surveillance intelligence for the dashboard.
 * No authentication required (data is de-identified).
 * 
 * Query Parameters:
 * - days: integer 1-30, default 7 (rolling window for daily timeline)
 */
router.get('/', async (req, res) => {
  try {
    const days = Math.min(Math.max(parseInt(req.query.days || '7', 10), 1), 30);
    const records = (await readAll()).filter((record) => !record.deleted);
    
    const alerts = detectOutbreaks(records);
    const diseaseChart = groupCounts(records, 'disease');
    const regionalChart = groupCounts(records, 'region');
    const dailyTimeline = buildDailyTimeline(records, days);

    return res.json({
      meta: {
        generatedAt: new Date().toISOString(),
        windowDays: days
      },
      summary: {
        totalReports: records.length,
        activeAlerts: alerts.length
      },
      alerts: alerts,
      diseaseChart: diseaseChart,
      regionalChart: regionalChart,
      dailyTimeline: dailyTimeline
    });
  } catch (error) {
    console.error('Trends error:', error);
    return res.status(500).json({
      error: true,
      message: 'Unable to load trend data.',
      code: 'TRENDS_ERROR'
    });
  }
});

/**
 * GET /api/trends/cases
 * Returns detailed case records (for testing/export).
 */
router.get('/cases', async (req, res) => {
  try {
    const records = (await readAll()).filter((record) => !record.deleted);
    return res.json(records.slice().sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)));
  } catch (error) {
    console.error('Trends cases error:', error);
    return res.status(500).json({
      error: true,
      message: 'Unable to load case records.',
      code: 'CASES_ERROR'
    });
  }
});

export default router;
