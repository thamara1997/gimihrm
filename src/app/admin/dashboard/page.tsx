import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { db } from '@/db';
import { employees, leaveRequests, attendanceRecords } from '@/db/schema';
import { eq, count, countDistinct } from 'drizzle-orm';
import { format } from 'date-fns';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const empCountResult = await db.select({ value: count() }).from(employees);
  const totalEmployees = empCountResult[0].value;

  const pendingLeavesResult = await db.select({ value: count() }).from(leaveRequests).where(eq(leaveRequests.status, 'pending'));
  const pendingLeaves = pendingLeavesResult[0].value;

  const today = format(new Date(), 'yyyy-MM-dd');
  const attendanceResult = await db.select({ value: countDistinct(attendanceRecords.employeeId) }).from(attendanceRecords).where(eq(attendanceRecords.date, today));
  const todayAttendance = attendanceResult[0].value;

  return (
    <div className="flex flex-col gap-6 h-full w-full p-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Admin Overview</h1>
        <p className="text-muted-foreground mt-1">Manage employees, review leave requests, and track attendance.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Employees</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalEmployees}</div>
            <p className="text-xs text-muted-foreground mt-1">Total workforce</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Pending Leaves</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">{pendingLeaves}</div>
            <p className="text-xs text-muted-foreground mt-1">Awaiting approval</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Today's Attendance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{todayAttendance} / {totalEmployees}</div>
            <p className="text-xs text-muted-foreground mt-1">{Number(totalEmployees) - Number(todayAttendance)} absent</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
