'use server';

import { db } from '@/db';
import { leaveRequests, leaveBalances } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { auth } from '../../auth';

export async function approveLeave(requestId: string, managerComment: string) {
  const session = await auth();
  if (!session?.user?.employeeId && session?.user?.role !== 'admin') {
    return { error: 'Unauthorized' };
  }

  // Find the request
  const requests = await db.select().from(leaveRequests).where(eq(leaveRequests.id, requestId)).limit(1);
  if (requests.length === 0) return { error: 'Not found' };
  
  const req = requests[0];
  if (req.status !== 'pending') return { error: 'Already processed' };

  // Calculate days/hours to deduct
  let deductAmount = 0;
  if (req.durationType === 'full_day') {
    // Calculate business days (excluding weekends)
    const start = new Date(req.startDate);
    const end = new Date(req.endDate);
    let count = 0;
    const cur = new Date(start);
    while (cur <= end) {
      const dayOfWeek = cur.getDay();
      if (dayOfWeek !== 0 && dayOfWeek !== 6) count++; 
      cur.setDate(cur.getDate() + 1);
    }
    deductAmount = count;
  } else if (req.durationType === 'half_day') {
    deductAmount = 0.5;
  } else if (req.durationType === 'hours') {
    deductAmount = (req.hours || 0) / 8; // Assuming 8 hour workday
  }

  // Approve request
  await db.update(leaveRequests).set({
    status: 'approved',
    managerComment,
    approverId: session?.user?.employeeId || null, // Assuming admin might not have employee profile, handled loosely
  }).where(eq(leaveRequests.id, requestId));

  // Deduct balance
  const balances = await db.select().from(leaveBalances)
    .where(and(
      eq(leaveBalances.employeeId, req.employeeId),
      eq(leaveBalances.leaveTypeId, req.leaveTypeId),
      eq(leaveBalances.year, new Date().getFullYear())
    )).limit(1);

  if (balances.length > 0) {
    const balance = balances[0];
    await db.update(leaveBalances)
      .set({ 
        used: balance.used + deductAmount,
        balance: balance.balance - deductAmount
      })
      .where(eq(leaveBalances.id, balance.id));
  }

  revalidatePath('/admin/leave');
  return { success: true };
}

export async function rejectLeave(requestId: string, managerComment: string) {
  const session = await auth();
  if (!session?.user?.employeeId && session?.user?.role !== 'admin') {
    return { error: 'Unauthorized' };
  }

  await db.update(leaveRequests).set({
    status: 'rejected',
    managerComment,
    approverId: session?.user?.employeeId || null,
  }).where(eq(leaveRequests.id, requestId));

  revalidatePath('/admin/leave');
  return { success: true };
}
