import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';
import * as dotenv from 'dotenv';
import bcrypt from 'bcryptjs';

dotenv.config({ path: '.env.local' });

const sql = neon(process.env.DATABASE_URL!);
const db = drizzle(sql, { schema });

async function main() {
  console.log('Seeding database...');

  // Hash password 'password123'
  const passwordHash = await bcrypt.hash('password123', 10);

  // Create Admin User
  const [adminUser] = await db.insert(schema.users).values({
    email: 'admin@hrm.com',
    passwordHash,
    role: 'admin',
  }).returning();

  await db.insert(schema.employees).values({
    userId: adminUser.id,
    firstName: 'Super',
    lastName: 'Admin',
    department: 'HR',
    designation: 'HR Manager',
    dateJoined: new Date().toISOString().split('T')[0],
  });

  // Create Employee User
  const [employeeUser] = await db.insert(schema.users).values({
    email: 'employee@hrm.com',
    passwordHash,
    role: 'employee',
  }).returning();

  await db.insert(schema.employees).values({
    userId: employeeUser.id,
    firstName: 'John',
    lastName: 'Doe',
    department: 'Engineering',
    designation: 'Software Engineer',
    dateJoined: new Date().toISOString().split('T')[0],
  });

  // Create Leave Types
  const leaveTypesToInsert = [
      { name: 'Annual Leave', code: 'ANN', description: 'Paid annual leave' },
      { name: 'Sick Leave', code: 'SIC', description: 'Paid sick leave', requiresDocument: true },
      { name: 'Casual Leave', code: 'CAS', description: 'Paid casual leave' }
    ];
  await db.insert(schema.leaveTypes).values(leaveTypesToInsert);

  console.log('Seeding complete! You can log in with admin@hrm.com / password123 or employee@hrm.com / password123');
}

main().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
