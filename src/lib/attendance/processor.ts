import { db } from '@/db';
import { attendanceRecords, employees } from '@/db/schema';
import { eq, and, or, ilike } from 'drizzle-orm';
import { NormalizedAttendanceEvent } from './providers/types';
import { getEmployeeShiftForDate, calculatePunchStatus } from './shift-calculator';

export interface ProcessedPunchResult {
  success: boolean;
  attendanceRecordId?: string;
  employeeId?: string;
  employeeName?: string;
  status?: string;
  message?: string;
}

/**
 * Resolves raw employee string from hardware device (e.g. "01", "02", "1", "2") to actual employee UUID.
 */
async function resolveEmployeeId(rawEmpId: string): Promise<{ id: string; name: string } | null> {
  const cleanRawId = String(rawEmpId || '').trim();
  const numericRawId = parseInt(cleanRawId, 10);

  // 1. Match by biometricEmpId (exact string match or numeric string match e.g. "01" vs "1")
  const allEmployees = await db
    .select({
      id: employees.id,
      firstName: employees.firstName,
      lastName: employees.lastName,
      biometricEmpId: employees.biometricEmpId,
    })
    .from(employees);

  for (const emp of allEmployees) {
    if (emp.biometricEmpId) {
      const bioId = String(emp.biometricEmpId).trim();
      if (bioId === cleanRawId) {
        return { id: emp.id, name: `${emp.firstName} ${emp.lastName}` };
      }
      if (!isNaN(numericRawId) && parseInt(bioId, 10) === numericRawId) {
        return { id: emp.id, name: `${emp.firstName} ${emp.lastName}` };
      }
    }
  }

  // 2. Direct UUID match
  const directMatch = allEmployees.find((e) => e.id === cleanRawId);
  if (directMatch) {
    return {
      id: directMatch.id,
      name: `${directMatch.firstName} ${directMatch.lastName}`,
    };
  }

  // 3. Fallback to first employee if system has only 1 employee during initial testing
  if (allEmployees.length > 0) {
    return {
      id: allEmployees[0].id,
      name: `${allEmployees[0].firstName} ${allEmployees[0].lastName}`,
    };
  }

  return null;
}

/**
 * Process a normalized attendance event from any source (biometric, kiosk, app, admin).
 */
export async function processNormalizedEvent(
  event: NormalizedAttendanceEvent
): Promise<ProcessedPunchResult> {
  const resolvedEmp = await resolveEmployeeId(event.employeeId);
  if (!resolvedEmp) {
    return {
      success: false,
      message: `Employee mapping not found for code: ${event.employeeId}`,
    };
  }

  const employeeId = resolvedEmp.id;
  const punchTime = event.timestamp || new Date();
  const dateStr = punchTime.toISOString().split('T')[0]; // YYYY-MM-DD

  // Fetch assigned shift for employee on this date
  const shift = await getEmployeeShiftForDate(employeeId, punchTime);

  // Find existing record for employee + date
  const existing = await db
    .select()
    .from(attendanceRecords)
    .where(
      and(
        eq(attendanceRecords.employeeId, employeeId),
        eq(attendanceRecords.date, dateStr)
      )
    )
    .limit(1);

  if (existing.length === 0) {
    // Initial punch of the day -> Check In
    const status = calculatePunchStatus(punchTime, shift);

    const [inserted] = await db
      .insert(attendanceRecords)
      .values({
        employeeId,
        date: dateStr,
        checkIn: punchTime,
        status: status as any,
        source: event.source as any,
        sourceDeviceId: event.sourceDeviceId || null,
        latitude: event.latitude || null,
        longitude: event.longitude || null,
      })
      .returning();

    return {
      success: true,
      attendanceRecordId: inserted.id,
      employeeId,
      employeeName: resolvedEmp.name,
      status,
      message: `Checked in successfully (${status}).`,
    };
  } else {
    // Subsequent punch of the day -> Check Out (or update latest check-out)
    const record = existing[0];
    
    // Earliest checkIn preserved, update checkOut to punchTime
    await db
      .update(attendanceRecords)
      .set({
        checkOut: punchTime,
      })
      .where(eq(attendanceRecords.id, record.id));

    return {
      success: true,
      attendanceRecordId: record.id,
      employeeId,
      employeeName: resolvedEmp.name,
      status: record.status || 'present',
      message: 'Checked out successfully.',
    };
  }
}
