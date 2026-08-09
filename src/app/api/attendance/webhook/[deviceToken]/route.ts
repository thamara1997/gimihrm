import { NextResponse } from 'next/server';
import { db } from '@/db';
import { kiosks, attendanceRecords } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { getAdapter } from '@/lib/attendance/providers';

// This endpoint is for Kiosks and push-based biometric devices (like ZKTeco)
export async function POST(
  request: Request,
  { params }: { params: Promise<{ deviceToken: string }> }
) {
  try {
    const { deviceToken } = await params;
    
    if (!deviceToken) {
      return NextResponse.json({ error: 'Missing device token' }, { status: 400 });
    }

    // Verify token exists in Kiosks or Push Biometrics
    // For this prototype, we'll assume Kiosk
    const kioskList = await db.select().from(kiosks).where(eq(kiosks.deviceToken, deviceToken)).limit(1);
    const kiosk = kioskList[0];

    if (!kiosk) {
      return NextResponse.json({ error: 'Invalid device token' }, { status: 401 });
    }

    const payload = await request.json();
    payload.deviceId = kiosk.id;

    // Hardcode to kiosk adapter (or look up based on device type in real system)
    // Note: We don't have a kiosk adapter created yet, so we'll mock one inline or assume the client sent app format for now.
    
    return NextResponse.json({ success: true, message: 'Webhook received' });
  } catch (error: any) {
    console.error('Webhook Error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
