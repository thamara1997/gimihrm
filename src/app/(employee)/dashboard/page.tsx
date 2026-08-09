import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AttendanceAction } from '@/components/attendance/attendance-action';
import { auth } from '../../../../auth';
import { db } from '@/db';
import { attendanceRecords, employees } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { format } from 'date-fns';
import { UserCircle } from 'lucide-react';

export default async function EmployeeDashboardPage() {
  const session = await auth();
  
  let hasCheckedIn = false;
  let hasCheckedOut = false;
  let checkInTime = null;
  let employeeProfile = null;

  if (session?.user?.employeeId) {
    // Fetch profile
    const profiles = await db.select().from(employees).where(eq(employees.id, session.user.employeeId)).limit(1);
    if (profiles.length > 0) employeeProfile = profiles[0];

    // Fetch attendance
    const today = format(new Date(), 'yyyy-MM-dd');
    const records = await db.select().from(attendanceRecords).where(
      and(
        eq(attendanceRecords.employeeId, session.user.employeeId),
        eq(attendanceRecords.date, today)
      )
    );
    
    if (records.length > 0) {
      hasCheckedIn = !!records[0].checkIn;
      hasCheckedOut = !!records[0].checkOut;
      checkInTime = records[0].checkIn ? format(new Date(records[0].checkIn), 'hh:mm a') : null;
    }
  }

  return (
    <div className="flex flex-col gap-6 h-full w-full p-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">
          Welcome back{employeeProfile ? `, ${employeeProfile.firstName}` : ''}
        </h1>
        <p className="text-muted-foreground mt-1">Here is a quick overview of your attendance and profile.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-4">
        {/* Profile Card */}
        <Card className="md:col-span-1 border-primary/20 bg-primary/5">
          <CardHeader className="pb-4">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <UserCircle className="h-5 w-5 text-primary" /> My Profile
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-1">
            <div className="font-semibold text-lg">{employeeProfile?.firstName} {employeeProfile?.lastName}</div>
            <div className="text-sm text-muted-foreground">{employeeProfile?.designation || 'No designation'}</div>
            <div className="text-sm text-muted-foreground mt-2 font-medium">{employeeProfile?.department || 'No department'}</div>
          </CardContent>
        </Card>

        <div className="md:col-span-3">
          <AttendanceAction hasCheckedIn={hasCheckedIn} hasCheckedOut={hasCheckedOut} />
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Leave Balance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">14 <span className="text-sm font-normal text-muted-foreground">Days</span></div>
            <p className="text-xs text-muted-foreground mt-1">Annual & Casual</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Attendance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{hasCheckedIn ? 'Present' : 'Not Checked In'}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {checkInTime ? `Checked in at ${checkInTime}` : 'Please check in above'}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Next Holiday</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Sep 15</div>
            <p className="text-xs text-muted-foreground mt-1">Binara Full Moon Poya Day</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
