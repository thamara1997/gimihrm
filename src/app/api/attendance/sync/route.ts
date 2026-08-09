import { NextResponse } from 'next/server';
import { db } from '@/db';
import { biometricDevices, attendanceRecords, employees } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { getAdapter } from '@/lib/attendance/providers';

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.split(' ')[1];
    
    // Find device by sync token
    const devices = await db.select().from(biometricDevices).where(eq(biometricDevices.syncToken, token)).limit(1);
    const device = devices[0];

    if (!device) {
      return NextResponse.json({ error: 'Invalid device token' }, { status: 401 });
    }

    const payload = await request.json();
    payload.deviceId = device.id; // Inject so the adapter knows

    // Route to the correct adapter based on the device's registered vendor
    const adapter = getAdapter(device.vendor);
    
    // Convert raw hardware payload to Normalized Attendance Event
    const normalizedEvents = await adapter.normalize(payload);

    if (normalizedEvents.length === 0) {
      return NextResponse.json({ success: true, count: 0 });
    }

    // Process each event
    for (const event of normalizedEvents) {
      // Find the employee (Assuming employeeId mapped to something we can look up, e.g. employee's UUID or a hardware ID field)
      // For this prototype, we'll try to find by ID or email
      // We would normally look up employee mapping here:
      let employeeIdToSave = event.employeeId;
      
      // Attempt to save to attendanceRecords
      await db.insert(attendanceRecords).values({
        employeeId: employeeIdToSave,
        date: event.timestamp.toISOString().split('T')[0], // YYYY-MM-DD
        checkIn: event.type === 'check_in' ? event.timestamp : null,
        checkOut: event.type === 'check_out' ? event.timestamp : null,
        source: event.source as any,
        sourceDeviceId: event.sourceDeviceId,
        latitude: event.latitude,
        longitude: event.longitude,
      });
    }

    // Update lastSyncedAt
    await db.update(biometricDevices)
      .set({ lastSyncedAt: new Date() })
      .where(eq(biometricDevices.id, device.id));

    return NextResponse.json({ success: true, count: normalizedEvents.length });
  } catch (error: any) {
    console.error('Attendance Sync Error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
