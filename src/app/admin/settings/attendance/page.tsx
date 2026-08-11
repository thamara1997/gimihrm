import { db } from '@/db';
import {
  attendanceSettings,
  biometricDevices,
  officeLocations,
  kiosks,
  shifts,
  employees,
} from '@/db/schema';
import AttendanceSettingsClient from './attendance-settings-client';

export const dynamic = 'force-dynamic';

export default async function AttendanceSettingsPage() {
  const [
    settingsList,
    deviceList,
    locationList,
    kioskList,
    shiftList,
    employeeList,
  ] = await Promise.all([
    db.select().from(attendanceSettings).limit(1),
    db.select().from(biometricDevices),
    db.select().from(officeLocations),
    db.select().from(kiosks),
    db.select().from(shifts),
    db
      .select({
        id: employees.id,
        firstName: employees.firstName,
        lastName: employees.lastName,
        department: employees.department,
      })
      .from(employees),
  ]);

  const settings = settingsList[0] || {
    enabledMethods: ['biometric', 'app', 'kiosk'],
    defaultGeofenceRadiusM: 2000,
  };

  return (
    <AttendanceSettingsClient
      settings={settings}
      biometricDevices={deviceList}
      officeLocations={locationList}
      kiosks={kioskList}
      shifts={shiftList}
      employees={employeeList}
    />
  );
}
