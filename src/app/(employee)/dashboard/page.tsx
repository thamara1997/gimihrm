import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AttendanceAction } from '@/components/attendance/attendance-action';
import { auth } from '../../../../auth';
import { db } from '@/db';
import { attendanceRecords, employees, holidayCalendar, leaveTypes } from '@/db/schema';
import { eq, and, gte, asc } from 'drizzle-orm';
import { format, parseISO } from 'date-fns';
import { UserCircle } from 'lucide-react';
import { syncEmployeeLeaveBalances } from '@/actions/leave';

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
    
    // Fetch leave balances
    const balances = await syncEmployeeLeaveBalances(session.user.employeeId);
    let totalBalance = 0;
    balances.forEach((b: any) => {
      totalBalance += b.balance;
    });
    employeeProfile.totalLeaveBalance = totalBalance;
  }

  // Fetch next holiday
  const today = format(new Date(), 'yyyy-MM-dd');
  const nextHolidays = await db.select().from(holidayCalendar)
    .where(gte(holidayCalendar.date, today))
    .orderBy(asc(holidayCalendar.date))
    .limit(1);
    
  const nextHoliday = nextHolidays.length > 0 ? nextHolidays[0] : null;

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
            <div className="text-2xl font-bold">{employeeProfile?.totalLeaveBalance !== undefined ? employeeProfile.totalLeaveBalance : '-' } <span className="text-sm font-normal text-muted-foreground">Days</span></div>
            <p className="text-xs text-muted-foreground mt-1">Available for use</p>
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
            {nextHoliday ? (
              <>
                <div className="text-2xl font-bold">{format(parseISO(nextHoliday.date), 'MMM d')}</div>
                <p className="text-xs text-muted-foreground mt-1">{nextHoliday.name}</p>
                {nextHoliday.optional && <span className="inline-block mt-2 text-[10px] uppercase bg-primary/10 text-primary px-2 py-0.5 rounded font-bold tracking-wider">Optional</span>}
              </>
            ) : (
              <div className="text-muted-foreground text-sm mt-2">No upcoming holidays</div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
