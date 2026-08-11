import { NextResponse } from 'next/server';
import { db } from '@/db';
import { biometricDevices } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { getAdapter } from '@/lib/attendance/providers';
import { processNormalizedEvent } from '@/lib/attendance/processor';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ webhookToken: string }> }
) {
  try {
    const { webhookToken } = await params;

    if (!webhookToken) {
      return NextResponse.json({ error: 'Missing webhook token' }, { status: 400 });
    }

    // Find device by webhookToken
    const devices = await db
      .select()
      .from(biometricDevices)
      .where(eq(biometricDevices.webhookToken, webhookToken))
      .limit(1);

    const device = devices[0];
    if (!device) {
      return NextResponse.json({ error: 'Invalid webhook token' }, { status: 404 });
    }

    const payload = await request.json();
    payload.deviceId = device.id;

    // Use vendor adapter
    const adapter = getAdapter(device.vendor);
    const normalizedEvents = await adapter.normalize(payload);

    let processedCount = 0;
    for (const event of normalizedEvents) {
      const res = await processNormalizedEvent(event);
      if (res.success) processedCount++;
    }

    // Mark device as active & set lastSyncedAt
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
      eventsProcessed: processedCount,
    });
  } catch (error: any) {
    console.error('Attendance Webhook Error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
