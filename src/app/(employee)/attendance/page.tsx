import { db } from '@/db';
import { attendanceRecords } from '@/db/schema';
import { auth } from '../../../../auth';
import { eq, desc } from 'drizzle-orm';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Fingerprint, Tablet, Smartphone, User } from 'lucide-react';
import { AttendanceAction } from '@/components/attendance/attendance-action';
import { format } from 'date-fns';

export const dynamic = 'force-dynamic';

export default async function EmployeeAttendancePage() {
  const session = await auth();
  const employeeId = session?.user?.employeeId;

  if (!employeeId) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        Employee profile not linked to account.
      </div>
    );
  }

  const today = format(new Date(), 'yyyy-MM-dd');
  const records = await db
    .select()
    .from(attendanceRecords)
    .where(eq(attendanceRecords.employeeId, employeeId))
    .orderBy(desc(attendanceRecords.date))
    .limit(30);

  const todayRecord = records.find((r) => r.date === today);
  const hasCheckedIn = !!todayRecord?.checkIn;
  const hasCheckedOut = !!todayRecord?.checkOut;

  const getSourceIcon = (source: string | null) => {
    switch (source) {
      case 'biometric':
        return <Fingerprint className="h-4 w-4 text-blue-500" />;
      case 'kiosk':
        return <Tablet className="h-4 w-4 text-purple-500" />;
      case 'app':
        return <Smartphone className="h-4 w-4 text-emerald-500" />;
      default:
        return <User className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusBadge = (status: string | null) => {
    switch (status) {
      case 'present':
        return <Badge className="bg-emerald-500/15 text-emerald-700">Present</Badge>;
      case 'late':
        return <Badge className="bg-amber-500/15 text-amber-700">Late</Badge>;
      case 'absent':
        return <Badge className="bg-red-500/15 text-red-700">Absent</Badge>;
      default:
        return <Badge variant="outline">Recorded</Badge>;
    }
  };

  return (
    <div className="flex-1 space-y-6 p-8 pt-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">My Attendance</h2>
        <p className="text-muted-foreground">
          View your daily attendance history and check-in status.
        </p>
      </div>

      <div className="max-w-xl">
        <AttendanceAction hasCheckedIn={hasCheckedIn} hasCheckedOut={hasCheckedOut} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Attendance History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/50 border-b">
                <tr>
                  <th className="p-3 font-medium">Date</th>
                  <th className="p-3 font-medium">Check In</th>
                  <th className="p-3 font-medium">Check Out</th>
                  <th className="p-3 font-medium">Status</th>
                  <th className="p-3 font-medium">Source</th>
                </tr>
              </thead>
              <tbody>
                {records.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-muted-foreground">
                      No attendance records found.
                    </td>
                  </tr>
                ) : (
                  records.map((r) => (
                    <tr key={r.id} className="border-b last:border-0 hover:bg-muted/30">
                      <td className="p-3 font-medium">{r.date}</td>
                      <td className="p-3 font-mono">
                        {r.checkIn ? new Date(r.checkIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--'}
                      </td>
                      <td className="p-3 font-mono">
                        {r.checkOut ? new Date(r.checkOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--'}
                      </td>
                      <td className="p-3">{getStatusBadge(r.status)}</td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          {getSourceIcon(r.source)}
                          <span className="capitalize text-xs">{r.source || 'App'}</span>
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
