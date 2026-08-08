'use server';

import { db } from '@/db';
import { attendanceRecords } from '@/db/schema';
import { auth } from '../../auth';
import { eq, and } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { format } from 'date-fns';

export async function checkIn() {
  const session = await auth();
  if (!session?.user?.employeeId) {
    return { error: 'Not authorized or employee record missing' };
  }

  const employeeId = session.user.employeeId;
  const today = format(new Date(), 'yyyy-MM-dd');

  // Ensure no existing check-in for today
  const existing = await db.select().from(attendanceRecords).where(
    and(
      eq(attendanceRecords.employeeId, employeeId),
      eq(attendanceRecords.date, today)
    )
  );

  if (existing.length > 0) {
    return { error: 'Already checked in today' };
  }

  await db.insert(attendanceRecords).values({
    employeeId,
    date: today,
    checkIn: new Date(),
    status: 'present'
  });

  revalidatePath('/dashboard');
  return { success: true };
}

export async function checkOut() {
  const session = await auth();
  if (!session?.user?.employeeId) {
    return { error: 'Not authorized or employee record missing' };
  }

  const employeeId = session.user.employeeId;
  const today = format(new Date(), 'yyyy-MM-dd');

  const existing = await db.select().from(attendanceRecords).where(
    and(
      eq(attendanceRecords.employeeId, employeeId),
      eq(attendanceRecords.date, today)
    )
  );

  if (existing.length === 0) {
    return { error: 'No check-in record found for today' };
  }

  const record = existing[0];
  if (record.checkOut) {
    return { error: 'Already checked out today' };
  }

  await db.update(attendanceRecords)
    .set({ checkOut: new Date() })
    .where(eq(attendanceRecords.id, record.id));

  revalidatePath('/dashboard');
  return { success: true };
}
