import { AttendanceProviderAdapter } from './types';
import { HikvisionAdapter } from './hikvision';
import { AppGeofenceAdapter } from './app-geofence';

export const ProviderRegistry: Record<string, AttendanceProviderAdapter> = {
  hikvision: new HikvisionAdapter(),
  app: new AppGeofenceAdapter(),
};

/**
 * Factory to get the correct adapter for a given source/vendor
 */
export function getAdapter(vendorOrSource: string): AttendanceProviderAdapter {
  const adapter = ProviderRegistry[vendorOrSource.toLowerCase()];
  if (!adapter) {
    throw new Error(`No attendance adapter registered for: ${vendorOrSource}`);
  }
  return adapter;
}
