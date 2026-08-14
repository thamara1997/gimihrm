import { db } from '@/db';
import { shifts, employeeShifts, attendanceSettings } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

export interface ShiftInfo {
  id: string;
  name: string;
  startTime: string; // "08:00"
  endTime: string;   // "17:00" or "15:00"
  graceMinutes: number;
  isOffDay?: boolean;
}

/**
 * Calculates attendance status based on shift timings.
 */
export function calculatePunchStatus(
  checkInDate: Date,
  shift: ShiftInfo
): 'present' | 'late' | 'half_day' {
  if (shift.isOffDay) {
    return 'present'; // Punches on Rest Day/Sunday are marked present
  }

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
 * Defaults to:
 * - Weekdays (Mon-Fri): 08:00 - 17:00 (8 AM - 5 PM)
 * - Saturday: 08:00 - 15:00 (8 AM - 3 PM)
 * - Sunday: OFF / Rest Day
 */
export async function getEmployeeShiftForDate(
  employeeId: string,
  date: Date
): Promise<ShiftInfo> {
  const dayOfWeek = date.getDay(); // 0 = Sunday, 1 = Monday ... 6 = Saturday

  // 1. Check explicit employee shift assignment for this day of week
  const assigned = await db
    .select({
      id: shifts.id,
      name: shifts.name,
      startTime: shifts.startTime,
      endTime: shifts.endTime,
      graceMinutes: shifts.graceMinutes,
      isOffDay: shifts.isOffDay,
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

  // 2. Fetch company attendance settings for configured weekly schedule
  const settingsList = await db.select().from(attendanceSettings).limit(1);
  const cfg = settingsList[0];

  const weekdayStart = cfg?.weekdayStartTime || '08:00';
  const weekdayEnd = cfg?.weekdayEndTime || '17:00';
  const satStart = cfg?.saturdayStartTime || '08:00';
  const satEnd = cfg?.saturdayEndTime || '15:00';
  const satIsOff = cfg?.saturdayIsOff ?? false;
  const sunIsOff = cfg?.sundayIsOff ?? true;
  const graceMinutes = cfg?.defaultGraceMinutes ?? 15;

  // Day 0 = Sunday
  if (dayOfWeek === 0) {
    if (sunIsOff) {
      return {
        id: 'sunday-off',
        name: 'Sunday (Rest Day)',
        startTime: '00:00',
        endTime: '00:00',
        graceMinutes: 0,
        isOffDay: true,
      };
    }
  }

  // Day 6 = Saturday
  if (dayOfWeek === 6) {
    if (satIsOff) {
      return {
        id: 'saturday-off',
        name: 'Saturday (Rest Day)',
        startTime: '00:00',
        endTime: '00:00',
        graceMinutes: 0,
        isOffDay: true,
      };
    }
    return {
      id: 'saturday-shift',
      name: `Saturday Shift (${satStart} - ${satEnd})`,
      startTime: satStart,
      endTime: satEnd,
      graceMinutes,
      isOffDay: false,
    };
  }

  // Days 1-5 = Weekdays (Mon-Fri)
  return {
    id: 'weekday-shift',
    name: `Weekday Shift (${weekdayStart} - ${weekdayEnd})`,
    startTime: weekdayStart,
    endTime: weekdayEnd,
    graceMinutes,
    isOffDay: false,
  };
}
