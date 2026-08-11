/**
 * Calculates distance between two GPS coordinates using the Haversine formula (returns distance in meters).
 */
export function calculateHaversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000; // Earth radius in meters
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export interface LocationGeofence {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
}

/**
 * Checks if given user coordinates fall within allowed radius of any registered office location.
 */
export function isWithinGeofence(
  userLat: number,
  userLon: number,
  officeLocations: LocationGeofence[],
  defaultRadiusMeters: number = 2000
): { inRange: boolean; matchedLocation?: LocationGeofence; minDistanceMeters: number } {
  if (officeLocations.length === 0) {
    // If no explicit office locations defined, accept by default
    return { inRange: true, minDistanceMeters: 0 };
  }

  let minDistance = Infinity;
  let matched: LocationGeofence | undefined;

  for (const loc of officeLocations) {
    const dist = calculateHaversineDistance(userLat, userLon, loc.latitude, loc.longitude);
    if (dist < minDistance) {
      minDistance = dist;
    }
    const allowedRadius = loc.radiusMeters || defaultRadiusMeters;
    if (dist <= allowedRadius) {
      matched = loc;
      return { inRange: true, matchedLocation: loc, minDistanceMeters: dist };
    }
  }

  return { inRange: false, matchedLocation: matched, minDistanceMeters: minDistance };
}
