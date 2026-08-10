import { db } from './src/db';
import { employees } from './src/db/schema';

async function main() {
  const emps = await db.select().from(employees);
  console.log(`Employees count: ${emps.length}`);
  process.exit(0);
}
main();
