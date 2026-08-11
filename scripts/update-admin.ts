import { db } from '../src/db';
import { users } from '../src/db/schema';
import { eq } from 'drizzle-orm';

async function main() {
  console.log("Setting darshanathamara143@gmail.com to Admin...");
  // Make the target email the admin
  await db.update(users).set({ role: 'admin' }).where(eq(users.email, 'darshanathamara143@gmail.com'));
  
  // Make sure the old admin@hrm.com is not an admin, or just leave it.
  
  console.log("Admin updated successfully!");
  process.exit(0);
}
main();
