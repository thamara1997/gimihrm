import { db } from '@/db';
import { shifts, employeeShifts } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

export interface ShiftInfo {
  id: string;
  name: string;
  startTime: string; // "09:00"
  endTime: string;   // "18:00"
  graceMinutes: number;
}

/**
 * Calculates attendance status based on shift timings.
 */
export function calculatePunchStatus(
  checkInDate: Date,
  shift: ShiftInfo
): 'present' | 'late' | 'half_day' {
  // Extract hours and minutes from shift start
  const [startHours, startMinutes] = shift.startTime.split(':').map(Number);
  
  // Shift start timestamp on check-in date
  const shiftStart = new Date(checkInDate);
  shiftStart.setHours(startHours, startMinutes, 0, 0);

  // Late threshold = shift start + grace minutes
  const lateThreshold = new Date(shiftStart.getTime() + shift.graceMinutes * 60 * 1000);

  if (checkInDate <= lateThreshold) {
    return 'present';
  } else {
    return 'late';
  }
}

/**
 * Retrieves the shift assigned to an employee for a specific day of week (0=Sunday ... 6=Saturday).
 * Returns default 09:00 - 18:00 shift if none explicitly assigned.
 */
export async function getEmployeeShiftForDate(
  employeeId: string,
  date: Date
): Promise<ShiftInfo> {
  const dayOfWeek = date.getDay();

  const assigned = await db
    .select({
      id: shifts.id,
      name: shifts.name,
      startTime: shifts.startTime,
      endTime: shifts.endTime,
      graceMinutes: shifts.graceMinutes,
    })
    .from(employeeShifts)
    .innerJoin(shifts, eq(employeeShifts.shiftId, shifts.id))
    .where(
      and(
        eq(employeeShifts.employeeId, employeeId),
        eq(employeeShifts.dayOfWeek, dayOfWeek)
      )
    )
    .limit(1);

  if (assigned.length > 0) {
    return assigned[0];
  }

  // Check if any default shift exists in DB
  const defaultShift = await db.select().from(shifts).limit(1);
  if (defaultShift.length > 0) {
    return {
      id: defaultShift[0].id,
      name: defaultShift[0].name,
      startTime: defaultShift[0].startTime,
      endTime: defaultShift[0].endTime,
      graceMinutes: defaultShift[0].graceMinutes,
    };
  }

  // Standard fallback shift
  return {
    id: 'default-shift',
    name: 'General Shift (9 AM - 6 PM)',
    startTime: '09:00',
    endTime: '18:00',
    graceMinutes: 15,
  };
}
