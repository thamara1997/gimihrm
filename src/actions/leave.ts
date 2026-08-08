'use server';

import { db } from '@/db';
import { leaveRequests } from '@/db/schema';
import { auth } from '../../auth';
import { revalidatePath } from 'next/cache';

export async function applyForLeave(formData: FormData) {
  const session = await auth();
  if (!session?.user?.employeeId) {
    return { error: 'Not authorized or employee record missing' };
  }

  const employeeId = session.user.employeeId;
  
  // For a real app, you'd want proper Zod validation here
  const leaveTypeId = formData.get('leaveTypeId') as string;
  const startDateStr = formData.get('startDate') as string;
  const endDateStr = formData.get('endDate') as string;
  const reason = formData.get('reason') as string;

  if (!leaveTypeId || !startDateStr || !endDateStr || !reason) {
    return { error: 'All fields are required.' };
  }
  
  const startDate = new Date(startDateStr);
  const endDate = new Date(endDateStr);
  
  if (startDate > endDate) {
    return { error: 'Start date cannot be after end date.' };
  }

  // Insert leave request
  await db.insert(leaveRequests).values({
    employeeId,
    leaveTypeId,
    startDate: startDateStr,
    endDate: endDateStr,
    reason,
    status: 'pending'
  });

  revalidatePath('/leave');
  return { success: true };
}
