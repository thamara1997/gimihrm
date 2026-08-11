import { db } from '../src/db';
import { employmentTypes, leaveTypes, leavePolicies, holidayCalendar } from '../src/db/schema';
import { eq, inArray } from 'drizzle-orm';

async function main() {
  console.log('Starting Leave Configuration Cleanup & Seeding...');

  // --- 1. Dedupe Employment Types and Add Trainee ---
  console.log('Cleaning up Employment Types...');
  const allEmpTypes = await db.select().from(employmentTypes);
  const keptTypes = new Map<string, string>(); // name -> id
  const idsToDelete: string[] = [];

  for (const t of allEmpTypes) {
    if (!keptTypes.has(t.name)) {
      keptTypes.set(t.name, t.id);
    } else {
      idsToDelete.push(t.id);
    }
  }

  // Delete duplicates safely (assuming cascade or no dependent rows since it's fresh)
  if (idsToDelete.length > 0) {
    await db.delete(employmentTypes).where(inArray(employmentTypes.id, idsToDelete));
    console.log(`Deleted ${idsToDelete.length} duplicate employment types.`);
  }

  // Ensure Trainee exists
  if (!keptTypes.has('Trainee')) {
    const inserted = await db.insert(employmentTypes).values({
      name: 'Trainee',
      isProbationary: true,
    }).returning();
    keptTypes.set('Trainee', inserted[0].id);
    console.log('Added Trainee employment type.');
  }

  // Ensure other types exist just in case
  const requiredEmpTypes = [
    { name: 'Permanent', isProbationary: false },
    { name: 'Probationary', isProbationary: true },
    { name: 'Contract', isProbationary: false },
  ];
  for (const req of requiredEmpTypes) {
    if (!keptTypes.has(req.name)) {
      const inserted = await db.insert(employmentTypes).values(req).returning();
      keptTypes.set(req.name, inserted[0].id);
      console.log(`Added missing ${req.name} employment type.`);
    }
  }

  // --- 2. Fix & Extend Leave Types ---
  console.log('Configuring Leave Types...');
  const allLeaveTypes = await db.select().from(leaveTypes);
  const leaveMap = new Map<string, string>(); // name -> id

  for (const lt of allLeaveTypes) {
    leaveMap.set(lt.name, lt.id);
    
    if (lt.name === 'Sick Leave' && !lt.requiresDocument) {
      await db.update(leaveTypes).set({ requiresDocument: true }).where(eq(leaveTypes.id, lt.id));
      console.log('Updated Sick Leave to require document.');
    }
  }

  if (!leaveMap.has('No-Pay Leave')) {
    const inserted = await db.insert(leaveTypes).values({
      name: 'No-Pay Leave', code: 'L4', defaultDays: 0, countsAsPaid: false, requiresDocument: false
    }).returning();
    leaveMap.set('No-Pay Leave', inserted[0].id);
    console.log('Added No-Pay Leave.');
  }

  if (!leaveMap.has('Short Leave')) {
    const inserted = await db.insert(leaveTypes).values({
      name: 'Short Leave', code: 'L5', defaultDays: 2, countsAsPaid: true, requiresDocument: false
    }).returning();
    leaveMap.set('Short Leave', inserted[0].id);
    console.log('Added Short Leave.');
  }

  // Add missing standard ones if any (from phase 4 planning)
  if (!leaveMap.has('Annual Leave')) {
    const inserted = await db.insert(leaveTypes).values({ name: 'Annual Leave', code: 'L1', defaultDays: 14, countsAsPaid: true, requiresDocument: false }).returning();
    leaveMap.set('Annual Leave', inserted[0].id);
  }
  if (!leaveMap.has('Casual Leave')) {
    const inserted = await db.insert(leaveTypes).values({ name: 'Casual Leave', code: 'L2', defaultDays: 7, countsAsPaid: true, requiresDocument: false }).returning();
    leaveMap.set('Casual Leave', inserted[0].id);
  }
  if (!leaveMap.has('Sick Leave')) {
    const inserted = await db.insert(leaveTypes).values({ name: 'Sick Leave', code: 'L3', defaultDays: 7, countsAsPaid: true, requiresDocument: true }).returning();
    leaveMap.set('Sick Leave', inserted[0].id);
  }

  // --- 3. Complete Policy Matrix ---
  console.log('Rebuilding Policy Matrix...');
  // Wipe all existing policies
  await db.delete(leavePolicies);
  
  const policiesToInsert = [
    // Permanent
    { empName: 'Permanent', lName: 'Annual Leave', accrualType: 'fixed_yearly', amount: 14, carryForwardAllowed: true, maxCarryForward: 5, forfeitsOnTypeChange: false },
    { empName: 'Permanent', lName: 'Casual Leave', accrualType: 'fixed_yearly', amount: 7, carryForwardAllowed: false, maxCarryForward: 0, forfeitsOnTypeChange: false },
    { empName: 'Permanent', lName: 'Sick Leave', accrualType: 'fixed_yearly', amount: 7, carryForwardAllowed: false, maxCarryForward: 0, forfeitsOnTypeChange: false },
    
    // Probationary
    { empName: 'Probationary', lName: 'Casual Leave', accrualType: 'monthly_accrual', amount: 1, carryForwardAllowed: true, maxCarryForward: 0, forfeitsOnTypeChange: true },
    { empName: 'Probationary', lName: 'Sick Leave', accrualType: 'monthly_accrual', amount: 0.5, carryForwardAllowed: true, maxCarryForward: 0, forfeitsOnTypeChange: true },
    
    // Trainee
    { empName: 'Trainee', lName: 'Sick Leave', accrualType: 'monthly_accrual', amount: 0.58, carryForwardAllowed: true, maxCarryForward: 0, forfeitsOnTypeChange: true },
    { empName: 'Trainee', lName: 'Casual Leave', accrualType: 'monthly_accrual', amount: 1, carryForwardAllowed: true, maxCarryForward: 0, forfeitsOnTypeChange: true },
    
    // Contract
    { empName: 'Contract', lName: 'Annual Leave', accrualType: 'fixed_yearly', amount: 14, carryForwardAllowed: false, maxCarryForward: 0, forfeitsOnTypeChange: false },
    { empName: 'Contract', lName: 'Casual Leave', accrualType: 'fixed_yearly', amount: 7, carryForwardAllowed: false, maxCarryForward: 0, forfeitsOnTypeChange: false },
    { empName: 'Contract', lName: 'Sick Leave', accrualType: 'fixed_yearly', amount: 7, carryForwardAllowed: false, maxCarryForward: 0, forfeitsOnTypeChange: false },
  ];

  for (const p of policiesToInsert) {
    const empId = keptTypes.get(p.empName);
    const lId = leaveMap.get(p.lName);
    if (!empId || !lId) {
      console.warn(`Could not find IDs for ${p.empName} and ${p.lName}`);
      continue;
    }
    await db.insert(leavePolicies).values({
      employmentTypeId: empId,
      leaveTypeId: lId,
      accrualType: p.accrualType as 'fixed_yearly' | 'monthly_accrual',
      amount: p.amount,
      carryForwardAllowed: p.carryForwardAllowed,
      maxCarryForward: p.maxCarryForward,
      forfeitsOnTypeChange: p.forfeitsOnTypeChange,
    });
  }
  console.log('Inserted 10 statutory leave policies.');

  // --- 4. Populate Holidays ---
  console.log('Seeding Holiday Calendar...');
  await db.delete(holidayCalendar); // Clean slate
  
  const holidays = [
    { name: 'Tamil Thai Pongal Day', date: '2026-01-14', type: 'public', optional: false },
    { name: 'Duruthu Full Moon Poya Day', date: '2026-01-22', type: 'poya', optional: true },
    { name: 'National Day', date: '2026-02-04', type: 'public', optional: false },
    { name: 'Navam Full Moon Poya Day', date: '2026-02-21', type: 'poya', optional: true },
    { name: 'Good Friday', date: '2026-04-03', type: 'public', optional: false },
    { name: 'Sinhala and Tamil New Year Eve', date: '2026-04-13', type: 'public', optional: false },
    { name: 'Sinhala and Tamil New Year Day', date: '2026-04-14', type: 'public', optional: false },
    { name: 'May Day', date: '2026-05-01', type: 'public', optional: false },
    { name: 'Vesak Full Moon Poya Day', date: '2026-05-20', type: 'poya', optional: true },
    { name: 'Poson Full Moon Poya Day', date: '2026-06-18', type: 'poya', optional: true },
    { name: 'Christmas Day', date: '2026-12-25', type: 'public', optional: false },
  ];

  for (const h of holidays) {
    await db.insert(holidayCalendar).values({
      name: h.name,
      date: h.date,
      type: h.type as 'public' | 'poya' | 'mercantile',
      optional: h.optional
    });
  }
  console.log('Seeded 2026 Sri Lankan Holidays.');

  console.log('Completed successfully!');
  process.exit(0);
}

main().catch(e => {
  console.error('Error during seeding:', e);
  process.exit(1);
});
