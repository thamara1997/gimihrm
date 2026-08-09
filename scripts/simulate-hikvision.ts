import { db } from '../src/db';
import { biometricDevices, employees } from '../src/db/schema';
import { eq } from 'drizzle-orm';
import crypto from 'crypto';

async function main() {
  console.log("Starting Hikvision Simulation...");

  // 1. Get any employee to attribute the punch to
  const employeeList = await db.select().from(employees).limit(1);
  if (employeeList.length === 0) {
    console.error("No employees found. Please create one in the UI first.");
    process.exit(1);
  }
  const emp = employeeList[0];
  console.log(`Will simulate punch for employee: ${emp.firstName} ${emp.lastName} (ID: ${emp.id})`);

  // 2. Ensure a dummy Hikvision device exists
  let deviceList = await db.select().from(biometricDevices).where(eq(biometricDevices.name, 'Simulated Hikvision')).limit(1);
  let device = deviceList[0];

  if (!device) {
    console.log("Creating dummy Hikvision device in DB...");
    const syncToken = crypto.randomUUID();
    const inserted = await db.insert(biometricDevices).values({
      name: 'Simulated Hikvision',
      vendor: 'hikvision',
      connectionMode: 'pull',
      syncToken: syncToken
    }).returning();
    device = inserted[0];
  }

  const token = device.syncToken;
  console.log(`Using Device Sync Token: ${token}`);

  // 3. Construct the fake ISAPI Payload
  // Hikvision usually sends `employeeNoString`. We will mock it as our employee's UUID for simplicity of this test.
  const payload = {
    AcsEvent: {
      InfoList: [
        {
          employeeNoString: emp.id, 
          time: new Date().toISOString(),
          attendanceStatus: "checkIn"
        }
      ]
    }
  };

  console.log("Sending payload to /api/attendance/sync ...");

  try {
    const res = await fetch('http://localhost:3000/api/attendance/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    console.log("Response Status:", res.status);
    console.log("Response Body:", data);

    if (res.status === 200 && data.success) {
      console.log(`✅ Successfully normalized ${data.count} event(s) into attendance_records!`);
    } else {
      console.error("❌ Failed to sync events.");
    }

  } catch (err) {
    console.error("Fetch failed (Make sure your Next.js server is running on port 3000!):", err);
  }

  process.exit(0);
}

main();
