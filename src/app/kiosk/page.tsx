import { db } from '@/db';
import { employees } from '@/db/schema';
import KioskClient from './kiosk-client';

export const dynamic = 'force-dynamic';

export default async function KioskPage() {
  const empList = await db
    .select({
      id: employees.id,
      firstName: employees.firstName,
      lastName: employees.lastName,
      department: employees.department,
    })
    .from(employees);

  const formattedEmployees = empList.map((e) => ({
    id: e.id,
    name: `${e.firstName} ${e.lastName}`,
    department: e.department || 'General',
  }));

  return <KioskClient employees={formattedEmployees} />;
}
