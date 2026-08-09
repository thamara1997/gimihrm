import { AttendanceProviderAdapter, NormalizedAttendanceEvent } from './types';

export class HikvisionAdapter implements AttendanceProviderAdapter {
  async normalize(payload: any): Promise<NormalizedAttendanceEvent[]> {
    // Expected payload: ISAPI JSON format from Hikvision Access Control
    // Example: { AcsEvent: { InfoList: [{ employeeNoString: "EMP-01", time: "2023-10-27T08:30:00+08:00", attendanceStatus: "checkIn" }] } }
    
    if (!payload?.AcsEvent?.InfoList) {
      return [];
    }

    const events: NormalizedAttendanceEvent[] = [];
    const infoList = payload.AcsEvent.InfoList;

    for (const info of infoList) {
      // Basic normalization logic (very simplified for the prototype)
      const type = (info.attendanceStatus?.toLowerCase().includes('out') || info.attendanceStatus === 'checkOut') ? 'check_out' : 'check_in';
      
      events.push({
        employeeId: info.employeeNoString, // In reality, we'd lookup DB to map Hikvision ID to our UUID
        timestamp: new Date(info.time),
        type,
        source: 'biometric',
        sourceDeviceId: payload.deviceId, // Passed from the sync agent
      });
    }

    return events;
  }
}
