import { haversine } from './haversine.js';

/**
 * Clinic registry for Hurungwe District.
 * Each clinic serves as a catchment anonymization target.
 */
const CLINICS = [
  {
    id: 'KDH',
    name: 'Karoi District Hospital',
    type: 'District Hospital',
    lat: -16.81,
    lng: 29.7,
    region: 'Karoi Urban Region'
  },
  {
    id: 'MGJ',
    name: 'Magunje District Hospital',
    type: 'District Hospital',
    lat: -16.4,
    lng: 29.35,
    region: 'Magunje Region'
  },
  {
    id: 'CHT',
    name: 'Chitindiva Clinic',
    type: 'Clinic',
    lat: -16.42,
    lng: 29.81,
    region: 'Chitindiva Region'
  },
  {
    id: 'KAZ',
    name: 'Kazangarare Clinic',
    type: 'Clinic',
    lat: -16.61,
    lng: 29.55,
    region: 'Kazangarare Region'
  },
  {
    id: 'KBV',
    name: 'Kebvunde Clinic',
    type: 'Clinic',
    lat: -16.53,
    lng: 29.70,
    region: 'Kebvunde Region'
  },
  {
    id: 'HRC',
    name: 'Hurungwe Central Hospital',
    type: 'Hospital',
    lat: -16.50,
    lng: 29.93,
    region: 'Hurungwe Central Region'
  },
  {
    id: 'TEN',
    name: 'Tengwe Clinic',
    type: 'Clinic',
    lat: -16.82,
    lng: 29.38,
    region: 'Tengwe Region'
  },
  {
    id: 'CHI',
    name: 'Chidamoyo Mission Hospital',
    type: 'Mission Hospital',
    lat: -16.72,
    lng: 29.56,
    region: 'Chidamoyo Region'
  },
  {
    id: 'NYA',
    name: 'Nyamhunga Clinic',
    type: 'Clinic',
    lat: -16.97,
    lng: 29.74,
    region: 'Nyamhunga Region'
  },
  {
    id: 'KPF',
    name: 'Kapfunde Clinic',
    type: 'Clinic',
    lat: -16.28,
    lng: 29.66,
    region: 'Kapfunde Region'
  }
];

/**
 * Resolves a patient's GPS coordinates to the nearest clinic and its region.
 * Anonymizes precise location to regional catchment area.
 * 
 * @param {number} lat - Patient latitude
 * @param {number} lng - Patient longitude
 * @returns {Object} { clinicId, clinicName, region, distanceKm }
 * @throws {Error} If coordinates are not finite numbers
 * 
 * @example
 * const resolved = resolveRegion(-16.42, 29.81);
 * // { clinicId: 'CHT', clinicName: 'Chitindiva Clinic', 
 * //   region: 'Chitindiva Region', distanceKm: 0.3 }
 */
function resolveRegion(lat, lng) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    throw new Error('Latitude and longitude must be finite numbers');
  }

  let nearest = null;
  let minDistance = Infinity;

  for (const clinic of CLINICS) {
    const distance = haversine(lat, lng, clinic.lat, clinic.lng);
    if (distance < minDistance) {
      minDistance = distance;
      nearest = { ...clinic, distanceKm: parseFloat(distance.toFixed(2)) };
    }
  }

  return {
    clinicId: nearest.id,
    clinicName: nearest.name,
    facilityType: nearest.type,
    region: nearest.region,
    distanceKm: nearest.distanceKm
  };
}

function calculateBearing(originLat, originLng, destinationLat, destinationLng) {
  const toRadians = degrees => degrees * Math.PI / 180;
  const toDegrees = radians => radians * 180 / Math.PI;
  const startLat = toRadians(originLat);
  const endLat = toRadians(destinationLat);
  const deltaLng = toRadians(destinationLng - originLng);
  const y = Math.sin(deltaLng) * Math.cos(endLat);
  const x = Math.cos(startLat) * Math.sin(endLat) - Math.sin(startLat) * Math.cos(endLat) * Math.cos(deltaLng);
  return Math.round((toDegrees(Math.atan2(y, x)) + 360) % 360);
}

function createOfflineRoute(originLat, originLng, clinic, distanceKm) {
  const bearing = calculateBearing(originLat, originLng, clinic.lat, clinic.lng);
  return {
    mode: 'offline',
    routeType: 'direct-clinic-link',
    distanceKm,
    bearingDegrees: bearing,
    polyline: [
      { lat: originLat, lng: originLng },
      { lat: clinic.lat, lng: clinic.lng }
    ],
    steps: [
      `Start from the reported user location and travel on the safest available road toward bearing ${bearing} degrees.`,
      `Estimated direct distance is ${distanceKm} km to ${clinic.name}; actual road distance may be longer.`,
      `On arrival, confirm the facility as ${clinic.name} in ${clinic.region}.`
    ]
  };
}

function getNearbyFacilities(lat, lng, limit = CLINICS.length) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    throw new Error('Latitude and longitude must be finite numbers');
  }

  return CLINICS
    .map(clinic => {
      const distance = haversine(lat, lng, clinic.lat, clinic.lng);
      return {
        id: clinic.id,
        name: clinic.name,
        type: clinic.type,
        region: clinic.region,
        coordinates: {
          lat: clinic.lat,
          lng: clinic.lng
        },
        distanceKm: parseFloat(distance.toFixed(2)),
        offlineRoute: createOfflineRoute(lat, lng, clinic, parseFloat(distance.toFixed(2)))
      };
    })
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, Math.max(1, limit));
}

/**
 * Returns the list of all clinics in the registry.
 * Used for the Regions page and settings display.
 * 
 * @returns {Array<Object>} Array of clinic objects with id, name, lat, lng, region
 */
function listClinics() {
  return [...CLINICS];
}

export {
  resolveRegion,
  getNearbyFacilities,
  calculateBearing,
  createOfflineRoute,
  listClinics,
  CLINICS
};
