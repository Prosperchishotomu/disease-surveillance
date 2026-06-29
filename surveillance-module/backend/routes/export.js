/**
 * Export Route
 * GET /api/export/csv - Export cases as CSV
 */

import express from 'express';
import { readAll } from '../lib/db.js';

const router = express.Router();

function escapeCsvField(field) {
  if (field === null || field === undefined) {
    return '';
  }
  const str = String(field);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

async function exportCsv(req, res) {
  try {
    const disease = req.query.disease ? req.query.disease.toLowerCase() : null;
    const region = req.query.region ? req.query.region.toLowerCase() : null;
    const severity = req.query.severity || null;
    const startDate = req.query.startDate ? new Date(req.query.startDate) : null;
    const endDate = req.query.endDate ? new Date(req.query.endDate) : null;
    const includeDeleted = req.query.includeDeleted === 'true';

    let records = await readAll();

    // Filter: deleted status
    if (!includeDeleted) {
      records = records.filter(r => !r.deleted);
    }

    // Apply filters
    if (disease) {
      records = records.filter(r => r.disease.toLowerCase().includes(disease));
    }
    if (region) {
      records = records.filter(r => r.region.toLowerCase().includes(region));
    }
    if (severity) {
      records = records.filter(r => r.severity === severity);
    }
    if (startDate && startDate instanceof Date && !isNaN(startDate)) {
      records = records.filter(r => new Date(r.timestamp) >= startDate);
    }
    if (endDate && endDate instanceof Date && !isNaN(endDate)) {
      const dayEnd = new Date(endDate);
      dayEnd.setHours(23, 59, 59, 999);
      records = records.filter(r => new Date(r.timestamp) <= dayEnd);
    }

    // Sort by timestamp descending
    records.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    // Build CSV
    const headers = [
      'id',
      'disease',
      'severity',
      'region',
      'clinicName',
      'source',
      'notes',
      'timestamp'
    ];

    const csvLines = [headers.join(',')];

    for (const record of records) {
      const row = [
        escapeCsvField(record.id),
        escapeCsvField(record.disease),
        escapeCsvField(record.severity),
        escapeCsvField(record.region),
        escapeCsvField(record.clinicName),
        escapeCsvField(record.source),
        escapeCsvField(record.notes),
        escapeCsvField(record.timestamp)
      ];
      csvLines.push(row.join(','));
    }

    const csv = csvLines.join('\n');

    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const filename = `hurungwe-cases-${dateStr}.csv`;

    res.set({
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="${filename}"`
    });

    res.send(csv);
  } catch (err) {
    console.error('GET /api/export/csv error:', err);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
}

router.get('/csv', exportCsv);
export default router;
