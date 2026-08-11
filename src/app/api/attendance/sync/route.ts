import { NextResponse } from 'next/server';
import { db } from '@/db';
import { biometricDevices } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { getAdapter } from '@/lib/attendance/providers';
import { processNormalizedEvent } from '@/lib/attendance/processor';

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized: missing Bearer token' }, { status: 401 });
    }

    const token = authHeader.split(' ')[1];
    
    // Find device by sync token
    const devices = await db
      .select()
      .from(biometricDevices)
      .where(eq(biometricDevices.syncToken, token))
      .limit(1);

    const device = devices[0];
    if (!device) {
      return NextResponse.json({ error: 'Invalid device token' }, { status: 401 });
    }

    const payload = await request.json();
    payload.deviceId = device.id;

    // Route to the registered vendor adapter (e.g. HikvisionAdapter)
    const adapter = getAdapter(device.vendor);
    
    // Normalize raw hardware payload into standardized event array
    const normalizedEvents = await adapter.normalize(payload);

    let processedCount = 0;
    const results = [];

    // Process each normalized event through core attendance engine
    for (const event of normalizedEvents) {
      const res = await processNormalizedEvent(event);
      if (res.success) processedCount++;
      results.push(res);
    }

    // Update device status & lastSyncedAt
    await db
      .update(biometricDevices)
      .set({
        status: 'active',
        lastSyncedAt: new Date(),
      })
      .where(eq(biometricDevices.id, device.id));

    return NextResponse.json({
      success: true,
      deviceId: device.id,
      deviceName: device.name,
      eventsProcessed: processedCount,
      details: results,
    });
  } catch (error: any) {
    console.error('Attendance Sync API Error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
