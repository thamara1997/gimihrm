import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { db } from '@/db';
import { leaveTypes, leaveRequests, leaveBalances } from '@/db/schema';
import { applyForLeave, syncEmployeeLeaveBalances } from '@/actions/leave';
import { auth } from '../../../../auth';
import { eq, and, desc } from 'drizzle-orm';
import LeaveFormClient from './leave-form-client';

export const dynamic = 'force-dynamic';

export default async function LeavePage() {
  const session = await auth();
  
  let types: { id: string, name: string }[] = [];
  let history: any[] = [];
  let balances: any[] = [];
  
  if (session?.user?.employeeId) {
    try {
      types = await db.select().from(leaveTypes);
      
      // Ensure balances are synced/created for this year before fetching
      await syncEmployeeLeaveBalances(session.user.employeeId);
      
      balances = await db.select({
        id: leaveBalances.id,
        leaveTypeName: leaveTypes.name,
        allocated: leaveBalances.allocated,
        used: leaveBalances.used,
        carriedForward: leaveBalances.carriedForward,
      })
      .from(leaveBalances)
      .innerJoin(leaveTypes, eq(leaveBalances.leaveTypeId, leaveTypes.id))
      .where(and(
        eq(leaveBalances.employeeId, session.user.employeeId),
        eq(leaveBalances.year, new Date().getFullYear())
      ));

      history = await db.select({
        id: leaveRequests.id,
        startDate: leaveRequests.startDate,
        endDate: leaveRequests.endDate,
        reason: leaveRequests.reason,
        status: leaveRequests.status,
        durationType: leaveRequests.durationType,
        hours: leaveRequests.hours,
        leaveTypeName: leaveTypes.name
      })
      .from(leaveRequests)
      .innerJoin(leaveTypes, eq(leaveRequests.leaveTypeId, leaveTypes.id))
      .where(eq(leaveRequests.employeeId, session.user.employeeId))
      .orderBy(desc(leaveRequests.createdAt))
      .limit(10);
    } catch(e) {
      console.error(e);
    }
  }

  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto w-full p-8 pt-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Leave Management</h1>
        <p className="text-muted-foreground mt-1">Check your balances and apply for time off.</p>
      </div>

      {/* Balance Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {balances.map(b => (
          <Card key={b.id}>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">{b.leaveTypeName}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{b.allocated + b.carriedForward - b.used}</div>
              <p className="text-xs text-muted-foreground mt-1">Days available</p>
              <div className="flex justify-between text-xs mt-4">
                <span>Total: {b.allocated + b.carriedForward}</span>
                <span>Used: {b.used}</span>
              </div>
            </CardContent>
          </Card>
        ))}
        {balances.length === 0 && (
          <div className="col-span-3 p-4 bg-muted/50 rounded-md text-center text-muted-foreground text-sm">
            No leave balances found for {new Date().getFullYear()}.
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="col-span-1 lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle>Apply for Leave</CardTitle>
            </CardHeader>
            <CardContent>
              <LeaveFormClient types={types} />
            </CardContent>
          </Card>
        </div>

        <div className="col-span-1 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Recent Requests</CardTitle>
            </CardHeader>
            <CardContent>
              {history.length === 0 ? (
                <p className="text-sm text-muted-foreground">No recent leave requests found.</p>
              ) : (
                <div className="space-y-4">
                  {history.map(req => (
                    <div key={req.id} className="flex justify-between items-center border-b pb-2 last:border-0 last:pb-0">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-medium">{req.leaveTypeName}</p>
                          <span className="text-xs bg-muted px-2 py-0.5 rounded capitalize">
                            {req.durationType.replace('_', ' ')}
                            {req.durationType === 'hours' && ` (${req.hours}h)`}
                          </span>
                        </div>
                        <p className="text-sm">{req.startDate} to {req.endDate}</p>
                        <p className="text-sm text-muted-foreground">{req.reason}</p>
                      </div>
                      <div className={`px-2 py-1 rounded text-xs font-medium capitalize ${
                        req.status === 'approved' ? 'bg-green-100 text-green-800' :
                        req.status === 'rejected' ? 'bg-red-100 text-red-800' :
                        'bg-yellow-100 text-yellow-800'
                      }`}>
                        {req.status}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
