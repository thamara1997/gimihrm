import { db } from '@/db';
import { attendanceRecords, employees } from '@/db/schema';
import { eq, desc } from 'drizzle-orm';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Smartphone, Fingerprint, Tablet, User } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminAttendancePage() {
  const records = await db
    .select({
      id: attendanceRecords.id,
      date: attendanceRecords.date,
      checkIn: attendanceRecords.checkIn,
      checkOut: attendanceRecords.checkOut,
      source: attendanceRecords.source,
      firstName: employees.firstName,
      lastName: employees.lastName,
    })
    .from(attendanceRecords)
    .innerJoin(employees, eq(attendanceRecords.employeeId, employees.id))
    .orderBy(desc(attendanceRecords.createdAt))
    .limit(50);

  const getSourceIcon = (source: string | null) => {
    switch (source) {
      case 'biometric': return <Fingerprint className="h-4 w-4 text-blue-500" title="Biometric Device" />;
      case 'kiosk': return <Tablet className="h-4 w-4 text-purple-500" title="Office Kiosk" />;
      case 'app': return <Smartphone className="h-4 w-4 text-green-500" title="Mobile App" />;
      default: return <User className="h-4 w-4 text-gray-500" title="Admin/Manual" />;
    }
  };

  return (
    <div className="flex-1 space-y-4 p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Live Attendance</h2>
          <p className="text-muted-foreground">
            Real-time view of employee punches across all devices and locations.
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Punches</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/50 border-b">
                <tr>
                  <th className="p-3 font-medium">Employee</th>
                  <th className="p-3 font-medium">Date</th>
                  <th className="p-3 font-medium">Check In</th>
                  <th className="p-3 font-medium">Check Out</th>
                  <th className="p-3 font-medium">Source</th>
                </tr>
              </thead>
              <tbody>
                {records.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-4 text-center text-muted-foreground">
                      No attendance records found. Simulate a punch to see it here!
                    </td>
                  </tr>
                ) : (
                  records.map((record) => (
                    <tr key={record.id} className="border-b last:border-0 hover:bg-muted/30">
                      <td className="p-3 font-medium">{record.firstName} {record.lastName}</td>
                      <td className="p-3">{record.date}</td>
                      <td className="p-3">{record.checkIn ? new Date(record.checkIn).toLocaleTimeString() : '--'}</td>
                      <td className="p-3">{record.checkOut ? new Date(record.checkOut).toLocaleTimeString() : '--'}</td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          {getSourceIcon(record.source)}
                          <span className="capitalize">{record.source || 'Manual'}</span>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
