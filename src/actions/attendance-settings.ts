'use server';

import { db } from '@/db';
import {
  attendanceSettings,
  officeLocations,
  kiosks,
  shifts,
  employeeShifts,
} from '@/db/schema';
import { eq } from 'drizzle-orm';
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

// --- Shifts ---
export async function createShift(data: { name: string; startTime: string; endTime: string; graceMinutes: number }) {
  try {
    const [shift] = await db
      .insert(shifts)
      .values({
        name: data.name,
        startTime: data.startTime,
        endTime: data.endTime,
        graceMinutes: data.graceMinutes || 15,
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

    // Delete existing shift assignments for employee for these days
    for (const day of data.daysOfWeek) {
      await db
        .delete(employeeShifts)
        .where(
          eq(employeeShifts.employeeId, data.employeeId)
        );
    }

    // Insert new shift mapping per day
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
