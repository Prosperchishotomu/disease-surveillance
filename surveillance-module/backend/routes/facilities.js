import express from 'express';
import { getNearbyFacilities, listClinics } from '../lib/anonymize.js';

const router = express.Router();

router.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    data: listClinics().map(facility => ({
      id: facility.id,
      name: facility.name,
      type: facility.type,
      region: facility.region,
      coordinates: {
        lat: facility.lat,
        lng: facility.lng
      }
    }))
  });
});

router.get('/nearby', (req, res) => {
  const lat = Number.parseFloat(req.query.lat);
  const lng = Number.parseFloat(req.query.lng);
  const limit = req.query.limit ? Number.parseInt(req.query.limit, 10) : undefined;

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return res.status(400).json({
      error: 'Validation failed',
      message: 'lat and lng query parameters are required'
    });
  }

  try {
    const facilities = getNearbyFacilities(lat, lng, limit);
    res.status(200).json({
      success: true,
      data: facilities,
      meta: {
        nearestFacility: facilities[0] || null,
        count: facilities.length
      }
    });
  } catch (err) {
    res.status(400).json({
      error: 'Validation failed',
      message: err.message
    });
  }
});

export default router;
