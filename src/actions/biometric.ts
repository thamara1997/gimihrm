'use server';

import { db } from '@/db';
import { biometricDevices } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { testHikvisionConnection } from '@/lib/attendance/hikvision-client';

export interface CreateDeviceInput {
  name: string;
  vendor: 'hikvision' | 'zkteco' | 'essl' | 'suprema' | 'other';
  connectionMode: 'poll' | 'live_stream' | 'push';
  host?: string;
  port?: number;
  username?: string;
  password?: string;
  pollIntervalSeconds?: number;
}

export async function createBiometricDevice(input: CreateDeviceInput) {
  try {
    const syncToken = crypto.randomUUID();
    const webhookToken = crypto.randomUUID();

    const [device] = await db
      .insert(biometricDevices)
      .values({
        name: input.name,
        vendor: input.vendor,
        connectionMode: input.connectionMode,
        host: input.host || null,
        port: input.port || 80,
        username: input.username || null,
        passwordEncrypted: input.password || null,
        pollIntervalSeconds: input.pollIntervalSeconds || 300,
        syncToken,
        webhookToken,
        status: 'active',
        isActive: true,
      })
      .returning();

    revalidatePath('/admin/settings/attendance');
    return { success: true, device };
  } catch (error: any) {
    return { error: error.message || 'Failed to create biometric device' };
  }
}

export async function testDeviceConnection(deviceIdOrHost: string, config?: { host: string; port: number; username?: string; password?: string }) {
  try {
    let host = config?.host;
    let port = config?.port || 80;
    let username = config?.username;
    let password = config?.password;

    if (!host && deviceIdOrHost) {
      const devices = await db
        .select()
        .from(biometricDevices)
        .where(eq(biometricDevices.id, deviceIdOrHost))
        .limit(1);

      if (devices.length > 0) {
        host = devices[0].host || '';
        port = devices[0].port || 80;
        username = devices[0].username || undefined;
        password = devices[0].passwordEncrypted || undefined;
      }
    }

    if (!host) {
      return { success: false, message: 'Host IP or domain is required to test connection.' };
    }

    const testResult = await testHikvisionConnection({
      host,
      port,
      username,
      password,
    });

    if (deviceIdOrHost && !config) {
      // Update device status in DB based on test result
      await db
        .update(biometricDevices)
        .set({
          status: testResult.success ? 'active' : 'offline',
          lastSyncedAt: testResult.success ? new Date() : undefined,
        })
        .where(eq(biometricDevices.id, deviceIdOrHost));

      revalidatePath('/admin/settings/attendance');
    }

    return testResult;
  } catch (error: any) {
    return { success: false, message: error.message || 'Connection test failed' };
  }
}

export async function toggleDeviceActive(deviceId: string, isActive: boolean) {
  try {
    await db
      .update(biometricDevices)
      .set({ isActive, status: isActive ? 'active' : 'offline' })
      .where(eq(biometricDevices.id, deviceId));

    revalidatePath('/admin/settings/attendance');
    return { success: true };
  } catch (error: any) {
    return { error: error.message || 'Failed to toggle device status' };
  }
}

export async function deleteBiometricDevice(deviceId: string) {
  try {
    await db.delete(biometricDevices).where(eq(biometricDevices.id, deviceId));
    revalidatePath('/admin/settings/attendance');
    return { success: true };
  } catch (error: any) {
    return { error: error.message || 'Failed to delete biometric device' };
  }
}
