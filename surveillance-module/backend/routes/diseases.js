/**
 * Diseases Route
 * GET /api/diseases - Disease statistics
 */

import express from 'express';
import { readAll } from '../lib/db.js';

const router = express.Router();

async function getDiseases(req, res) {
  try {
    const now = new Date();
    const diseaseFilter = req.query.disease ? req.query.disease.toLowerCase() : null;
    const regionFilter = req.query.region ? req.query.region.toLowerCase() : null;
    const patientFilter = req.query.patient ? req.query.patient.toLowerCase() : null;
    const startDate = req.query.startDate ? new Date(req.query.startDate) : null;
    const endDate = req.query.endDate ? new Date(req.query.endDate) : null;
    let records = (await readAll()).filter(r => !r.deleted);

    if (diseaseFilter) {
      records = records.filter(r => String(r.disease || '').toLowerCase().includes(diseaseFilter));
    }
    if (regionFilter) {
      records = records.filter(r => String(r.region || '').toLowerCase().includes(regionFilter));
    }
    if (patientFilter) {
      records = records.filter(r => (
        String(r.id || '').toLowerCase().includes(patientFilter) ||
        String(r.notes || '').toLowerCase().includes(patientFilter) ||
        String(r.clinicName || '').toLowerCase().includes(patientFilter) ||
        (r.symptoms || []).some(symptom => String(symptom).toLowerCase().includes(patientFilter))
      ));
    }
    if (startDate && startDate instanceof Date && !isNaN(startDate)) {
      records = records.filter(r => new Date(r.timestamp) >= startDate);
    }
    if (endDate && endDate instanceof Date && !isNaN(endDate)) {
      const dayEnd = new Date(endDate);
      dayEnd.setHours(23, 59, 59, 999);
      records = records.filter(r => new Date(r.timestamp) <= dayEnd);
    }

    const last7DaysStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const last14DaysStart = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
    const last30DaysStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const prior14DaysStart = new Date(now.getTime() - 28 * 24 * 60 * 60 * 1000);

    const last7Days = records.filter(r => new Date(r.timestamp) >= last7DaysStart);
    const last14Days = records.filter(r => new Date(r.timestamp) >= last14DaysStart);
    const last30Days = records.filter(r => new Date(r.timestamp) >= last30DaysStart);
    const prior14Days = records.filter(r => {
      const t = new Date(r.timestamp);
      return t >= prior14DaysStart && t < new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
    });

    // Get unique disease list
    const diseases = [...new Set(records.map(r => r.disease))].sort();

    const diseaseStats = diseases.map(disease => {
      const diseaseRecords = records.filter(r => r.disease === disease);
      const last7 = last7Days.filter(r => r.disease === disease);
      const last30 = last30Days.filter(r => r.disease === disease);
      const high = diseaseRecords.filter(r => r.severity === 'High').length;
      const medium = diseaseRecords.filter(r => r.severity === 'Medium').length;
      const low = diseaseRecords.filter(r => r.severity === 'Low').length;

      // Most affected region
      const regionCounts = diseaseRecords.reduce((acc, r) => {
        acc[r.region] = (acc[r.region] || 0) + 1;
        return acc;
      }, {});
      const mostAffectedRegion = Object.entries(regionCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'None';

      // Last reported
      const lastReport = diseaseRecords
        .map(r => new Date(r.timestamp))
        .sort((a, b) => b - a)[0];

      // Trend calculation
      const last14Count = last14Days.filter(r => r.disease === disease).length;
      const prior14Count = prior14Days.filter(r => r.disease === disease).length;
      const trend = last14Count > prior14Count ? 'up' : last14Count < prior14Count ? 'down' : 'stable';

      return {
        name: disease,
        totalCases: diseaseRecords.length,
        last7Days: last7.length,
        last30Days: last30.length,
        highSeverity: high,
        mediumSeverity: medium,
        lowSeverity: low,
        mostAffected: mostAffectedRegion,
        lastReportedAt: lastReport ? lastReport.toISOString() : null,
        percentOfTotal: records.length ? parseFloat(((diseaseRecords.length / records.length) * 100).toFixed(1)) : 0,
        trend
      };
    });

    res.status(200).json({
      success: true,
      data: diseaseStats,
      filters: {
        disease: diseaseFilter || null,
        region: regionFilter || null,
        patient: patientFilter || null,
        startDate: startDate ? startDate.toISOString().split('T')[0] : null,
        endDate: endDate ? endDate.toISOString().split('T')[0] : null
      }
    });
  } catch (err) {
    console.error('GET /api/diseases error:', err);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
}

router.get('/', getDiseases);
export default router;
