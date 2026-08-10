import { db } from '../src/db';
import { employmentTypes, leaveTypes, leavePolicies } from '../src/db/schema';
import { eq } from 'drizzle-orm';

async function main() {
  console.log("Seeding Leave Policies & Employment Types...");

  // 1. Seed Employment Types
  const permanent = await db.insert(employmentTypes).values({
    name: 'Permanent',
    isProbationary: false,
  }).returning();

  const probation = await db.insert(employmentTypes).values({
    name: 'Probationary',
    isProbationary: true,
  }).returning();

  const contract = await db.insert(employmentTypes).values({
    name: 'Contract',
    isProbationary: false,
  }).returning();

  // 2. Fetch or create Leave Types (Assume they were created in the initial seed, if not create them)
  let types = await db.select().from(leaveTypes);
  if (types.length === 0) {
    types = await db.insert(leaveTypes).values([
      { name: 'Annual Leave', code: 'ANN', description: 'Paid annual leave' },
      { name: 'Sick Leave', code: 'SIC', description: 'Paid sick leave', requiresDocument: true },
      { name: 'Casual Leave', code: 'CAS', description: 'Paid casual leave' }
    ]).returning();
  }

  const annual = types.find(t => t.name.includes('Annual'))!;
  const sick = types.find(t => t.name.includes('Sick'))!;
  const casual = types.find(t => t.name.includes('Casual'))!;

  // 3. Seed Policies Matrix

  // --- PERMANENT POLICIES ---
  // Permanent: 14 Annual (yearly, up to 14 carry forward)
  await db.insert(leavePolicies).values({
    employmentTypeId: permanent[0].id,
    leaveTypeId: annual.id,
    accrualType: 'fixed_yearly',
    amount: 14,
    carryForwardAllowed: true,
    maxCarryForward: 14,
    forfeitsOnTypeChange: false,
  });

  // Permanent: 7 Casual
  await db.insert(leavePolicies).values({
    employmentTypeId: permanent[0].id,
    leaveTypeId: casual.id,
    accrualType: 'fixed_yearly',
    amount: 7,
    carryForwardAllowed: false,
  });

  // Permanent: 7 Sick
  await db.insert(leavePolicies).values({
    employmentTypeId: permanent[0].id,
    leaveTypeId: sick.id,
    accrualType: 'fixed_yearly',
    amount: 7,
    carryForwardAllowed: false,
  });

  // --- PROBATIONARY POLICIES ---
  // Probationary: No Annual, 1 Casual per month, 0.5 Sick per month
  await db.insert(leavePolicies).values({
    employmentTypeId: probation[0].id,
    leaveTypeId: casual.id,
    accrualType: 'monthly_accrual',
    amount: 1, // 1 per month
    carryForwardAllowed: true,
    maxCarryForward: 6, // max during 6 month probation
    forfeitsOnTypeChange: true, // vanishes on becoming permanent
  });

  await db.insert(leavePolicies).values({
    employmentTypeId: probation[0].id,
    leaveTypeId: sick.id,
    accrualType: 'monthly_accrual',
    amount: 0.5,
    carryForwardAllowed: true,
    maxCarryForward: 3,
    forfeitsOnTypeChange: true,
  });

  console.log("✅ Seed completed successfully!");
  process.exit(0);
}

main().catch(e => {
  console.error("Seed failed:", e);
  process.exit(1);
});
