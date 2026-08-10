'use server';

import { db } from '@/db';
import { employmentTypes, leaveTypes, leavePolicies, holidayCalendar } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';

export async function getEmploymentTypes() {
  return await db.select().from(employmentTypes);
}

export async function getLeaveTypes() {
  return await db.select().from(leaveTypes);
}

export async function getLeavePolicies() {
  const policies = await db
    .select({
      id: leavePolicies.id,
      employmentTypeName: employmentTypes.name,
      leaveTypeName: leaveTypes.name,
      accrualType: leavePolicies.accrualType,
      amount: leavePolicies.amount,
      carryForwardAllowed: leavePolicies.carryForwardAllowed,
      employmentTypeId: leavePolicies.employmentTypeId,
      leaveTypeId: leavePolicies.leaveTypeId,
      maxCarryForward: leavePolicies.maxCarryForward,
      forfeitsOnTypeChange: leavePolicies.forfeitsOnTypeChange,
    })
    .from(leavePolicies)
    .innerJoin(employmentTypes, eq(leavePolicies.employmentTypeId, employmentTypes.id))
    .innerJoin(leaveTypes, eq(leavePolicies.leaveTypeId, leaveTypes.id));
  return policies;
}

export async function getHolidays() {
  return await db.select().from(holidayCalendar);
}

export async function createEmploymentType(data: { name: string; isProbationary: boolean }) {
  await db.insert(employmentTypes).values(data);
  revalidatePath('/admin/settings/leave');
  return { success: true };
}

export async function createLeaveType(data: { name: string; code: string; defaultDays: number; countsAsPaid: boolean; requiresDocument: boolean }) {
  await db.insert(leaveTypes).values(data);
  revalidatePath('/admin/settings/leave');
  return { success: true };
}

export async function createLeavePolicy(data: { 
  employmentTypeId: string; 
  leaveTypeId: string; 
  accrualType: 'fixed_yearly' | 'monthly_accrual';
  amount: number;
  carryForwardAllowed: boolean;
  maxCarryForward: number;
  forfeitsOnTypeChange: boolean;
}) {
  await db.insert(leavePolicies).values(data);
  revalidatePath('/admin/settings/leave');
  return { success: true };
}

export async function createHoliday(data: { name: string; date: string; type: 'public' | 'poya' | 'mercantile'; optional: boolean }) {
  await db.insert(holidayCalendar).values(data);
  revalidatePath('/admin/settings/leave');
  return { success: true };
}

export async function updateEmploymentType(id: string, data: { name: string; isProbationary: boolean }) {
  await db.update(employmentTypes).set(data).where(eq(employmentTypes.id, id));
  revalidatePath('/admin/settings/leave');
  return { success: true };
}

export async function deleteEmploymentType(id: string) {
  await db.delete(employmentTypes).where(eq(employmentTypes.id, id));
  revalidatePath('/admin/settings/leave');
  return { success: true };
}

export async function updateLeaveType(id: string, data: { name: string; code: string; defaultDays: number; countsAsPaid: boolean; requiresDocument: boolean }) {
  await db.update(leaveTypes).set(data).where(eq(leaveTypes.id, id));
  revalidatePath('/admin/settings/leave');
  return { success: true };
}

export async function deleteLeaveType(id: string) {
  await db.delete(leaveTypes).where(eq(leaveTypes.id, id));
  revalidatePath('/admin/settings/leave');
  return { success: true };
}

export async function updateLeavePolicy(id: string, data: { 
  employmentTypeId: string; 
  leaveTypeId: string; 
  accrualType: 'fixed_yearly' | 'monthly_accrual';
  amount: number;
  carryForwardAllowed: boolean;
  maxCarryForward: number;
  forfeitsOnTypeChange: boolean;
}) {
  await db.update(leavePolicies).set(data).where(eq(leavePolicies.id, id));
  revalidatePath('/admin/settings/leave');
  return { success: true };
}

export async function deleteLeavePolicy(id: string) {
  await db.delete(leavePolicies).where(eq(leavePolicies.id, id));
  revalidatePath('/admin/settings/leave');
  return { success: true };
}

export async function updateHoliday(id: string, data: { name: string; date: string; type: 'public' | 'poya' | 'mercantile'; optional: boolean }) {
  await db.update(holidayCalendar).set(data).where(eq(holidayCalendar.id, id));
  revalidatePath('/admin/settings/leave');
  return { success: true };
}

export async function deleteHoliday(id: string) {
  await db.delete(holidayCalendar).where(eq(holidayCalendar.id, id));
  revalidatePath('/admin/settings/leave');
  return { success: true };
}

