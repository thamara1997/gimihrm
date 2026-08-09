export type NormalizedAttendanceEvent = {
  organizationId?: string; // Optional if single-tenant currently
  employeeId: string;
  timestamp: Date;
  type: "check_in" | "check_out";
  source: "biometric" | "kiosk" | "app" | "admin";
  sourceDeviceId?: string; // which device/kiosk generated it
  latitude?: number;       // only present for app-source events
  longitude?: number;
};

export interface AttendanceProviderAdapter {
  /**
   * Processes an incoming payload and normalizes it into our standard event shape.
   */
  normalize(payload: any): Promise<NormalizedAttendanceEvent[]>;
}
