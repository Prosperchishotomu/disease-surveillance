/**
 * Haversine Great-Circle Distance Calculator
 * Calculates the shortest distance between two geographical points on Earth.
 * 
 * @param {number} lat1 - Latitude of first point in decimal degrees (-90 to 90)
 * @param {number} lng1 - Longitude of first point in decimal degrees (-180 to 180)
 * @param {number} lat2 - Latitude of second point in decimal degrees (-90 to 90)
 * @param {number} lng2 - Longitude of second point in decimal degrees (-180 to 180)
 * @returns {number} Distance in kilometres
 * @throws {Error} If coordinates are not finite numbers
 * 
 * @example
 * const distanceKm = haversine(-16.25, 29.85, -16.42, 29.81);
 * console.log(distanceKm); // ~19.2 km
 */
function haversine(lat1, lng1, lat2, lng2) {
  if (!Number.isFinite(lat1) || !Number.isFinite(lng1) || 
      !Number.isFinite(lat2) || !Number.isFinite(lng2)) {
    throw new Error('All coordinates must be finite numbers');
  }

  const R = 6371; // Earth's radius in kilometres
  const toRad = Math.PI / 180;

  const dLat = (lat2 - lat1) * toRad;
  const dLng = (lng2 - lng1) * toRad;

  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) *
            Math.sin(dLng / 2) * Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export { haversine };
