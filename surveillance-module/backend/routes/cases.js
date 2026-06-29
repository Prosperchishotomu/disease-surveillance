
import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { appendCase, readAll, findById, updateById } from '../lib/db.js';
import { getNearbyFacilities, resolveRegion } from '../lib/anonymize.js';

const router = express.Router();

/**
 * Persist an anonymized case record under the nearest facility catchment region.
 */
async function logCase({
  predictedDisease,
  severity,
  userLocation,
  source,
  notes,
  symptoms = [],
  selectedFacility = null,
  reportStandard = null,
  prediction = null
}) {
  if (!predictedDisease || !predictedDisease.trim()) {
    const error = new Error('Disease is required');
    error.status = 400;
    error.field = 'predictedDisease';
    throw error;
  }

  if (!severity || !['Low', 'Medium', 'High'].includes(severity)) {
    const error = new Error('Severity must be Low, Medium, or High');
    error.status = 400;
    error.field = 'severity';
    throw error;
  }

  if (!userLocation) {
    const error = new Error('User location is required');
    error.status = 400;
    error.field = 'userLocation';
    throw error;
  }

  const lat = userLocation.latitude;
  const lng = userLocation.longitude;

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    const error = new Error('Latitude and longitude must be valid numbers');
    error.status = 400;
    error.field = 'userLocation';
    throw error;
  }

  if (notes && typeof notes === 'string' && notes.length > 300) {
    const error = new Error('Notes must not exceed 300 characters');
    error.status = 400;
    error.field = 'notes';
    throw error;
  }

  const regionData = resolveRegion(lat, lng);
  const nearbyFacilities = getNearbyFacilities(lat, lng);
  const now = new Date().toISOString();

  // Deduplication & Spam Prevention
  const existingRecords = await readAll();
  
  // 1. Exact ID Idempotency (prevents network double-submits)
  const incomingId = arguments[0].id;
  if (incomingId) {
    const existing = existingRecords.find(r => r.id === incomingId);
    if (existing) {
      return { record: existing, responseData: existing, meta: { duplicate: true } };
    }
  }

  // 2. Clinical Cooldown (prevents spamming the same disease/severity in the same region within 5 minutes)
  const fiveMinsAgo = new Date(Date.now() - 5 * 60 * 1000);
  const recentDuplicate = existingRecords.find(r => 
    r.disease === predictedDisease && 
    r.severity === severity && 
    r.region === regionData.region && 
    new Date(r.timestamp) >= fiveMinsAgo
  );

  if (recentDuplicate) {
    const error = new Error('Duplicate case detected. Please wait 5 minutes before logging the exact same clinical case in this region.');
    error.status = 429;
    error.field = 'duplicate';
    throw error;
  }

  const record = {
    id: incomingId || uuidv4(),
    disease: predictedDisease,
    severity,
    region: regionData.region,
    clinicId: regionData.clinicId,
    clinicName: regionData.clinicName,
    facilityType: regionData.facilityType,
    source: source || 'mobile-app',
    notes: notes || '',
    symptoms: prediction?.symptoms || symptoms || [],
    symptomCorrections: prediction?.corrections || [],
    predictionConfidence: prediction?.confidence ?? null,
    topPredictions: prediction?.topPredictions || [],
    selectedFacility,
    reportStandard: reportStandard || {
      format: 'IDSR-compatible minimum case notification',
      fields: ['eventDate', 'symptoms', 'severity', 'suspectedDisease', 'location', 'facilityReferral']
    },
    timestamp: now,
    createdAt: now,
    deleted: false
  };

  const savedRecord = await appendCase(record);

  return {
    record: savedRecord,
    responseData: {
      id: savedRecord.id,
      disease: savedRecord.disease,
      severity: savedRecord.severity,
      region: savedRecord.region,
      clinicName: savedRecord.clinicName,
      facilityType: savedRecord.facilityType,
      symptoms: savedRecord.symptoms,
      symptomCorrections: savedRecord.symptomCorrections,
      predictionConfidence: savedRecord.predictionConfidence,
      timestamp: savedRecord.timestamp
    },
    meta: {
      resolvedRegion: regionData.region,
      nearestFacility: regionData.clinicName,
      facilityType: regionData.facilityType,
      distanceKm: regionData.distanceKm,
      nearbyFacilities,
      prediction
    }
  };
}

/**
 * POST /api/cases - Log a new case
 */
async function postCase(req, res) {
  try {
    const result = await logCase(req.body);

    res.status(201).json({
      success: true,
      data: result.responseData,
      meta: result.meta
    });
  } catch (err) {
    if (err.status === 400) {
      return res.status(400).json({
        error: 'Validation failed',
        field: err.field,
        message: err.message
      });
    }
    console.error('POST /api/cases error:', err);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
}

/**
 * GET /api/cases - Get paginated, filterable cases
 */
async function getCases(req, res) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const disease = req.query.disease ? req.query.disease.toLowerCase() : null;
    const region = req.query.region ? req.query.region.toLowerCase() : null;
    const severity = req.query.severity || null;
    const source = req.query.source ? req.query.source.toLowerCase() : null;
    const patient = req.query.patient ? req.query.patient.toLowerCase() : null;
    const startDate = req.query.startDate ? new Date(req.query.startDate) : null;
    const endDate = req.query.endDate ? new Date(req.query.endDate) : null;
    const sortBy = req.query.sortBy || 'timestamp';
    const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;

    let records = await readAll();

    // Filter: exclude deleted
    records = records.filter(r => !r.deleted);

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
    if (source) {
      records = records.filter(r => String(r.source || '').toLowerCase().includes(source));
    }
    if (patient) {
      records = records.filter(r => (
        String(r.id || '').toLowerCase().includes(patient) ||
        String(r.notes || '').toLowerCase().includes(patient) ||
        String(r.clinicName || '').toLowerCase().includes(patient) ||
        (r.symptoms || []).some(symptom => String(symptom).toLowerCase().includes(patient))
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

    // Sort
    records.sort((a, b) => {
      let aVal = a[sortBy];
      let bVal = b[sortBy];
      if (sortBy === 'timestamp' || sortBy === 'createdAt') {
        aVal = new Date(aVal).getTime();
        bVal = new Date(bVal).getTime();
      }
      if (aVal < bVal) return -sortOrder;
      if (aVal > bVal) return sortOrder;
      return 0;
    });

    // Paginate
    const total = records.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;
    const paginatedRecords = records.slice(start, start + limit);

    res.status(200).json({
      success: true,
      data: paginatedRecords,
      pagination: {
        total,
        page,
        limit,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      },
      filters: {
        disease: disease || null,
        region: region || null,
        severity: severity || null,
        source: source || null,
        patient: patient || null,
        startDate: startDate ? startDate.toISOString().split('T')[0] : null,
        endDate: endDate ? endDate.toISOString().split('T')[0] : null
      }
    });
  } catch (err) {
    console.error('GET /api/cases error:', err);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
}

/**
 * GET /api/cases/:id - Get single case by id
 */
async function getCaseById(req, res) {
  try {
    const { id } = req.params;
    const record = await findById(id);

    if (!record) {
      return res.status(404).json({
        error: 'Case not found',
        id
      });
    }

    res.status(200).json({
      success: true,
      data: record
    });
  } catch (err) {
    console.error('GET /api/cases/:id error:', err);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
}

/**
 * DELETE /api/cases/:id - Soft-delete a case
 */
async function deleteCase(req, res) {
  try {
    const { id } = req.params;
    const record = await findById(id);

    if (!record) {
      return res.status(404).json({
        error: 'Case not found',
        id
      });
    }

    // Soft delete
    const now = new Date().toISOString();
    const updated = await updateById(id, {
      deleted: true,
      deletedAt: now
    });

    res.status(200).json({
      success: true,
      data: updated
    });
  } catch (err) {
    if (err.code === 'NOT_FOUND') {
      return res.status(404).json({
        error: 'Case not found',
        id: req.params.id
      });
    }
    console.error('DELETE /api/cases/:id error:', err);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
}

/**
 * POST /api/cases/sync - Bulk log multiple cases (offline PWA sync)
 */
async function syncCases(req, res) {
  try {
    const { cases } = req.body;
    if (!Array.isArray(cases)) {
      return res.status(400).json({
        success: false,
        error: 'Expected cases array for synchronization'
      });
    }

    const currentRecords = await readAll();
    const existingIds = new Set(currentRecords.map(r => r.id));

    const results = [];
    let skippedCount = 0;

    for (const caseData of cases) {
      if (caseData.id && existingIds.has(caseData.id)) {
        skippedCount++;
        continue;
      }

      const lat = caseData.lat ?? caseData.userLocation?.latitude;
      const lng = caseData.lng ?? caseData.userLocation?.longitude;

      if (!lat || !lng) {
        skippedCount++;
        continue;
      }

      const payload = {
        predictedDisease: caseData.disease || caseData.predictedDisease,
        severity: caseData.severity,
        userLocation: { latitude: Number(lat), longitude: Number(lng) },
        source: caseData.source || 'mobile-offline',
        notes: caseData.notes || '',
        prediction: caseData.prediction || {
          symptoms: caseData.symptoms || [],
          confidence: caseData.predictionConfidence || caseData.confidence || 1.0,
          topPredictions: caseData.topPredictions || []
        }
      };

      const result = await logCase(payload);
      results.push(result.responseData);
    }

    res.status(201).json({
      success: true,
      syncedCount: results.length,
      skippedCount,
      data: results
    });
  } catch (err) {
    console.error('Bulk sync failed:', err);
    res.status(500).json({
      success: false,
      error: 'Bulk synchronization failed: ' + err.message
    });
  }
}

/**
 * GET /api/cases/hotspots - Aggregated case details per region for mapping
 */
async function getHotspots(req, res) {
  try {
    const records = await readAll();
    const active = records.filter(r => !r.deleted);

    const hotspots = {};
    for (const record of active) {
      const key = record.clinicName || record.region || 'Unknown';
      if (!hotspots[key]) {
        hotspots[key] = {
          clinicName: record.clinicName || 'Unknown',
          region: record.region || 'Unknown',
          totalCases: 0,
          highSeverity: 0,
          diseases: {}
        };
      }
      hotspots[key].totalCases++;
      if (record.severity === 'High') {
        hotspots[key].highSeverity++;
      }
      hotspots[key].diseases[record.disease] = (hotspots[key].diseases[record.disease] || 0) + 1;
    }

    res.status(200).json({
      success: true,
      data: Object.values(hotspots)
    });
  } catch (err) {
    console.error('Failed to get hotspots:', err);
    res.status(500).json({
      success: false,
      error: 'Failed to retrieve hotspots: ' + err.message
    });
  }
}

// Mount handlers on router
router.post('/sync', syncCases);
router.get('/hotspots', getHotspots);
router.post('/', postCase);
router.get('/', getCases);
router.get('/:id', getCaseById);
router.delete('/:id', deleteCase);

export { logCase };
export default router;
