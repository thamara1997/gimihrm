import { AttendanceProviderAdapter, NormalizedAttendanceEvent } from './types';

export class HikvisionAdapter implements AttendanceProviderAdapter {
  async normalize(payload: any): Promise<NormalizedAttendanceEvent[]> {
    // Hikvision ISAPI events can arrive as:
    // 1. { AcsEvent: { InfoList: [...] } }
    // 2. { AccessControlEvent: { employeeNoString: '...', time: '...', type: '...' } }
    // 3. Array of raw ISAPI event objects

    const events: NormalizedAttendanceEvent[] = [];
    const deviceId = payload?.deviceId || payload?.sourceDeviceId;

    let rawList: any[] = [];

    if (Array.isArray(payload)) {
      rawList = payload;
    } else if (Array.isArray(payload?.AcsEvent?.InfoList)) {
      rawList = payload.AcsEvent.InfoList;
    } else if (Array.isArray(payload?.AcsEventSearch?.InfoList)) {
      rawList = payload.AcsEventSearch.InfoList;
    } else if (Array.isArray(payload?.InfoList)) {
      rawList = payload.InfoList;
    } else if (Array.isArray(payload?.events)) {
      rawList = payload.events;
    } else if (payload?.AcsEvent) {
      rawList = [payload.AcsEvent];
    } else if (payload?.AccessControlEvent) {
      rawList = [payload.AccessControlEvent];
    } else if (payload?.employeeNoString || payload?.employeeId || payload?.cardNo || payload?.employeeNo) {
      rawList = [payload];
    }

    for (const item of rawList) {
      const empId = item.employeeNoString || item.employeeId || item.employeeNo || item.cardNo;
      if (!empId) continue;

      const rawTime = item.time || item.timestamp || item.eventTime;
      const parsedDate = rawTime ? new Date(rawTime) : new Date();

      // Determine punch type
      let type: 'check_in' | 'check_out' = 'check_in';
      const statusStr = String(item.attendanceStatus || item.type || item.eventType || item.direction || '').toLowerCase();
      
      if (statusStr.includes('out') || statusStr === 'checkout' || item.type === 2) {
        type = 'check_out';
      }

      events.push({
        employeeId: String(empId),
        timestamp: isNaN(parsedDate.getTime()) ? new Date() : parsedDate,
        type,
        source: 'biometric',
        sourceDeviceId: deviceId,
      });
    }

    return events;
  }
}
