'use server';

import { db } from '@/db';
import { leaveRequests, leaveBalances, leavePolicies, employees } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { auth } from '../../auth';
import { revalidatePath } from 'next/cache';

export async function applyForLeave(formData: FormData) {
  const session = await auth();
  if (!session?.user?.employeeId) {
    return { error: 'Not authorized or employee record missing' };
  }

  const employeeId = session.user.employeeId;
  
  const leaveTypeId = formData.get('leaveTypeId') as string;
  const startDateStr = formData.get('startDate') as string;
  const endDateStr = formData.get('endDate') as string;
  const reason = formData.get('reason') as string;
  const durationType = formData.get('durationType') as 'full_day' | 'half_day' | 'hours';
  const hoursStr = formData.get('hours') as string;

  if (!leaveTypeId || !startDateStr || !endDateStr || !reason) {
    return { error: 'All core fields are required.' };
  }
  
  const startDate = new Date(startDateStr);
  const endDate = new Date(endDateStr);
  
  if (startDate > endDate) {
    return { error: 'Start date cannot be after end date.' };
  }

  let hours = null;
  if (durationType === 'hours') {
    hours = parseFloat(hoursStr);
    if (isNaN(hours) || hours <= 0) {
      return { error: 'Invalid hours specified.' };
    }
  }

  // Insert leave request
  await db.insert(leaveRequests).values({
    employeeId,
    leaveTypeId,
    startDate: startDateStr,
    endDate: endDateStr,
    durationType: durationType || 'full_day',
    hours,
    reason,
    status: 'pending'
  });

  revalidatePath('/leave');
  return { success: true };
}

export async function syncEmployeeLeaveBalances(employeeId: string) {
  const currentYear = new Date().getFullYear();
  
  const existing = await db.select().from(leaveBalances).where(and(
    eq(leaveBalances.employeeId, employeeId),
    eq(leaveBalances.year, currentYear)
  ));
  
  if (existing.length > 0) return existing;
  
  const employeeResult = await db.select().from(employees).where(eq(employees.id, employeeId));
  const employee = employeeResult[0];
  if (!employee || !employee.employmentTypeId) return [];
  
  const policies = await db.select().from(leavePolicies).where(eq(leavePolicies.employmentTypeId, employee.employmentTypeId));
  if (policies.length === 0) return [];
  
  const newBalances = policies.map(p => ({
    employeeId,
    leaveTypeId: p.leaveTypeId,
    year: currentYear,
    balance: p.amount,
    allocated: p.amount,
    used: 0,
    carriedForward: 0,
  }));
  
  await db.insert(leaveBalances).values(newBalances);
  
  return await db.select().from(leaveBalances).where(and(
    eq(leaveBalances.employeeId, employeeId),
    eq(leaveBalances.year, currentYear)
  ));
}

export async function getAdminLeaveRequests() {
  const requests = await db.query.leaveRequests.findMany({
    with: {
      employee: true,
      leaveType: true,
    },
    orderBy: (requests, { desc }) => [desc(requests.createdAt)],
  });
  return requests;
}

export async function approveLeaveRequest(requestId: string) {
  const requestResult = await db.select().from(leaveRequests).where(eq(leaveRequests.id, requestId));
  const req = requestResult[0];
  if (!req || req.status !== 'pending') return { error: 'Invalid request' };
  
  let daysToDeduct = 0;
  if (req.durationType === 'full_day') {
    const start = new Date(req.startDate);
    const end = new Date(req.endDate);
    let count = 0;
    const cur = new Date(start);
    while (cur <= end) {
      const dayOfWeek = cur.getDay();
      if (dayOfWeek !== 0 && dayOfWeek !== 6) count++; 
      cur.setDate(cur.getDate() + 1);
    }
    daysToDeduct = count;
  } else if (req.durationType === 'half_day') {
    daysToDeduct = 0.5;
  } else if (req.durationType === 'hours') {
    daysToDeduct = (req.hours || 0) / 8;
  }
  
  await db.update(leaveRequests).set({ status: 'approved' }).where(eq(leaveRequests.id, requestId));
  
  const currentYear = new Date(req.startDate).getFullYear();
  const balanceResult = await db.select().from(leaveBalances).where(and(
    eq(leaveBalances.employeeId, req.employeeId),
    eq(leaveBalances.leaveTypeId, req.leaveTypeId),
    eq(leaveBalances.year, currentYear)
  ));
  
  if (balanceResult.length > 0) {
    const bal = balanceResult[0];
    await db.update(leaveBalances).set({
      used: bal.used + daysToDeduct,
      balance: bal.balance - daysToDeduct
    }).where(eq(leaveBalances.id, bal.id));
  }
  
  revalidatePath('/admin/leave');
  return { success: true };
}

export async function rejectLeaveRequest(requestId: string) {
  await db.update(leaveRequests).set({ status: 'rejected' }).where(eq(leaveRequests.id, requestId));
  revalidatePath('/admin/leave');
  return { success: true };
}
