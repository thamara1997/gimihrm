import { AttendanceProviderAdapter, NormalizedAttendanceEvent } from './types';

export class AppGeofenceAdapter implements AttendanceProviderAdapter {
  async normalize(payload: any): Promise<NormalizedAttendanceEvent[]> {
    // Expected payload: Mobile app sending { employeeId, type, latitude, longitude }
    
    if (!payload?.employeeId || !payload?.latitude || !payload?.longitude) {
      throw new Error("Invalid payload for App Geofence adapter");
    }

    // In a full implementation, we'd calculate Haversine distance against officeLocations here
    // For now, we trust the client or defer validation to the service layer.

    return [{
      employeeId: payload.employeeId,
      timestamp: new Date(), // Use server time to prevent client spoofing
      type: payload.type || 'check_in',
      source: 'app',
      latitude: payload.latitude,
      longitude: payload.longitude,
    }];
  }
}
