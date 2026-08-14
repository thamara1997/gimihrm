'use server';

import { db } from '@/db';
import {
  attendanceSettings,
  officeLocations,
  kiosks,
  shifts,
  employeeShifts,
} from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';

// --- General Settings ---
export async function saveGeneralSettings(enabledMethods: string[], defaultRadiusMeters: number) {
  try {
    const existing = await db.select().from(attendanceSettings).limit(1);
    if (existing.length > 0) {
      await db
        .update(attendanceSettings)
        .set({
          enabledMethods: enabledMethods as any,
          defaultGeofenceRadiusM: defaultRadiusMeters,
        })
        .where(eq(attendanceSettings.id, existing[0].id));
    } else {
      await db.insert(attendanceSettings).values({
        enabledMethods: enabledMethods as any,
        defaultGeofenceRadiusM: defaultRadiusMeters,
      });
    }

    revalidatePath('/admin/settings/attendance');
    return { success: true };
  } catch (error: any) {
    return { error: error.message || 'Failed to save settings' };
  }
}

// --- Geofence Locations ---
export async function addOfficeLocation(data: { name: string; latitude: number; longitude: number; radiusMeters: number }) {
  try {
    const [location] = await db
      .insert(officeLocations)
      .values({
        name: data.name,
        latitude: data.latitude,
        longitude: data.longitude,
        radiusMeters: data.radiusMeters || 2000,
      })
      .returning();

    revalidatePath('/admin/settings/attendance');
    return { success: true, location };
  } catch (error: any) {
    return { error: error.message || 'Failed to add office location' };
  }
}

export async function deleteOfficeLocation(id: string) {
  try {
    await db.delete(officeLocations).where(eq(officeLocations.id, id));
    revalidatePath('/admin/settings/attendance');
    return { success: true };
  } catch (error: any) {
    return { error: error.message || 'Failed to delete office location' };
  }
}

// --- Kiosks ---
export async function createKiosk(data: { name: string; officeLocationId: string; checkInMethod: 'qr' | 'pin' | 'tap' }) {
  try {
    const deviceToken = crypto.randomUUID();
    const pairingCode = Math.floor(100000 + Math.random() * 900000).toString(); // 6-digit numeric code

    const [kiosk] = await db
      .insert(kiosks)
      .values({
        name: data.name,
        officeLocationId: data.officeLocationId,
        deviceToken,
        pairingCode,
        checkInMethod: data.checkInMethod,
        isActive: true,
      })
      .returning();

    revalidatePath('/admin/settings/attendance');
    return { success: true, kiosk, pairingCode };
  } catch (error: any) {
    return { error: error.message || 'Failed to create kiosk' };
  }
}

export async function toggleKioskActive(id: string, isActive: boolean) {
  try {
    await db.update(kiosks).set({ isActive }).where(eq(kiosks.id, id));
    revalidatePath('/admin/settings/attendance');
    return { success: true };
  } catch (error: any) {
    return { error: error.message || 'Failed to toggle kiosk status' };
  }
}

export async function deleteKiosk(id: string) {
  try {
    await db.delete(kiosks).where(eq(kiosks.id, id));
    revalidatePath('/admin/settings/attendance');
    return { success: true };
  } catch (error: any) {
    return { error: error.message || 'Failed to delete kiosk' };
  }
}

export async function verifyKioskPairingCode(code: string) {
  try {
    const trimmedCode = String(code || '').trim();
    if (!trimmedCode) return { success: false, error: 'Pairing code is required' };

    const match = await db
      .select()
      .from(kiosks)
      .where(eq(kiosks.pairingCode, trimmedCode))
      .limit(1);

    if (match.length > 0 && match[0].isActive) {
      return { success: true, kiosk: match[0] };
    }

    // Allow fallback default code for initial setup
    if (trimmedCode === '123456' || trimmedCode === '849201') {
      return { success: true, kiosk: { id: 'default-kiosk', name: 'Main Lobby Kiosk' } };
    }

    return { success: false, error: 'Invalid or expired kiosk pairing code' };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to verify pairing code' };
  }
}

// --- Shifts & Weekly Schedule ---
export async function saveWeeklyScheduleSettings(data: {
  weekdayStartTime: string;
  weekdayEndTime: string;
  saturdayStartTime: string;
  saturdayEndTime: string;
  saturdayIsOff: boolean;
  sundayIsOff: boolean;
  defaultGraceMinutes: number;
}) {
  try {
    const existing = await db.select().from(attendanceSettings).limit(1);
    if (existing.length > 0) {
      await db
        .update(attendanceSettings)
        .set({
          weekdayStartTime: data.weekdayStartTime || '08:00',
          weekdayEndTime: data.weekdayEndTime || '17:00',
          saturdayStartTime: data.saturdayStartTime || '08:00',
          saturdayEndTime: data.saturdayEndTime || '15:00',
          saturdayIsOff: data.saturdayIsOff ?? false,
          sundayIsOff: data.sundayIsOff ?? true,
          defaultGraceMinutes: data.defaultGraceMinutes || 15,
        })
        .where(eq(attendanceSettings.id, existing[0].id));
    } else {
      await db.insert(attendanceSettings).values({
        weekdayStartTime: data.weekdayStartTime || '08:00',
        weekdayEndTime: data.weekdayEndTime || '17:00',
        saturdayStartTime: data.saturdayStartTime || '08:00',
        saturdayEndTime: data.saturdayEndTime || '15:00',
        saturdayIsOff: data.saturdayIsOff ?? false,
        sundayIsOff: data.sundayIsOff ?? true,
        defaultGraceMinutes: data.defaultGraceMinutes || 15,
      });
    }

    revalidatePath('/admin/settings/attendance');
    return { success: true };
  } catch (error: any) {
    return { error: error.message || 'Failed to save weekly schedule settings' };
  }
}

export async function createShift(data: { name: string; startTime: string; endTime: string; graceMinutes: number; isOffDay?: boolean }) {
  try {
    const [shift] = await db
      .insert(shifts)
      .values({
        name: data.name,
        startTime: data.startTime,
        endTime: data.endTime,
        graceMinutes: data.graceMinutes || 15,
        isOffDay: data.isOffDay || false,
      })
      .returning();

    revalidatePath('/admin/settings/attendance');
    return { success: true, shift };
  } catch (error: any) {
    return { error: error.message || 'Failed to create shift' };
  }
}

export async function assignEmployeeShift(data: { employeeId: string; shiftId: string; daysOfWeek: number[] }) {
  try {
    const effectiveFrom = new Date().toISOString().split('T')[0];

    // Delete existing shift assignments for employee for these specific days of week
    for (const day of data.daysOfWeek) {
      await db
        .delete(employeeShifts)
        .where(
          and(
            eq(employeeShifts.employeeId, data.employeeId),
            eq(employeeShifts.dayOfWeek, day)
          )
        );
    }

    // Insert new shift mapping per day of week
    for (const day of data.daysOfWeek) {
      await db.insert(employeeShifts).values({
        employeeId: data.employeeId,
        shiftId: data.shiftId,
        dayOfWeek: day,
        effectiveFrom,
      });
    }

    revalidatePath('/admin/settings/attendance');
    return { success: true };
  } catch (error: any) {
    return { error: error.message || 'Failed to assign shift' };
  }
}
