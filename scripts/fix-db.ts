import { db } from '../src/db';
import { sql } from 'drizzle-orm';

async function main() {
  console.log("Fixing DB schema...");
  try {
    await db.execute(sql`ALTER TABLE "employees" ADD COLUMN IF NOT EXISTS "employment_type_id" uuid REFERENCES "employment_types"("id");`);
    console.log("Added employment_type_id to employees table.");
  } catch(e: any) {
    console.error("Warning (might already exist):", e.message);
  }

  process.exit(0);
}

main();
