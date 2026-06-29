/**
 * Regions Route
 * GET /api/regions - Regional case statistics
 */

import express from 'express';
import { readAll } from '../lib/db.js';
import { listClinics } from '../lib/anonymize.js';
import { detectOutbreaks } from '../lib/outbreak.js';

const router = express.Router();

async function getRegions(req, res) {
  try {
    const now = new Date();
    const records = (await readAll()).filter(r => !r.deleted);
    const alerts = detectOutbreaks(records, now);

    const last7DaysStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const last30DaysStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const clinics = listClinics();

    const regionData = clinics.map(clinic => {
      const regionRecords = records.filter(r => r.region === clinic.region);
      const last7 = regionRecords.filter(r => new Date(r.timestamp) >= last7DaysStart);
      const last30 = regionRecords.filter(r => new Date(r.timestamp) >= last30DaysStart);

      // Count alerts for this region
      const regionAlerts = alerts.filter(a => a.region === clinic.region);
      const criticalAlerts = regionAlerts.filter(a => a.level === 'CRITICAL').length;
      const warningAlerts = regionAlerts.filter(a => a.level === 'WARNING').length;

      // Top disease for this region
      const diseaseCounts = regionRecords.reduce((acc, r) => {
        acc[r.disease] = (acc[r.disease] || 0) + 1;
        return acc;
      }, {});
      const topDisease = Object.entries(diseaseCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'None';

      // Last case timestamp
      const lastCase = regionRecords
        .map(r => new Date(r.timestamp))
        .sort((a, b) => b - a)[0];

      return {
        id: clinic.id,
        clinicName: clinic.name,
        region: clinic.region,
        coordinates: {
          lat: clinic.lat,
          lng: clinic.lng
        },
        stats: {
          totalCases: regionRecords.length,
          last7Days: last7.length,
          last30Days: last30.length,
          criticalAlerts,
          warningAlerts,
          topDisease,
          lastCaseAt: lastCase ? lastCase.toISOString() : null
        }
      };
    });

    res.status(200).json({
      success: true,
      data: regionData
    });
  } catch (err) {
    console.error('GET /api/regions error:', err);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
}

router.get('/', getRegions);
export default router;
