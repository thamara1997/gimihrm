import { db } from '@/db';
import { leaveRequests, employees, leaveTypes } from '@/db/schema';
import { eq, desc } from 'drizzle-orm';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import LeaveActionButtons from './leave-action-buttons';

export const dynamic = 'force-dynamic';

export default async function AdminLeavePage() {
  const requests = await db
    .select({
      id: leaveRequests.id,
      startDate: leaveRequests.startDate,
      endDate: leaveRequests.endDate,
      durationType: leaveRequests.durationType,
      hours: leaveRequests.hours,
      reason: leaveRequests.reason,
      status: leaveRequests.status,
      firstName: employees.firstName,
      lastName: employees.lastName,
      leaveTypeName: leaveTypes.name,
      createdAt: leaveRequests.createdAt,
    })
    .from(leaveRequests)
    .innerJoin(employees, eq(leaveRequests.employeeId, employees.id))
    .innerJoin(leaveTypes, eq(leaveRequests.leaveTypeId, leaveTypes.id))
    .orderBy(desc(leaveRequests.createdAt));

  return (
    <div className="flex-1 space-y-4 p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Leave Management</h2>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Leave Requests</CardTitle>
          <CardDescription>Approve or reject employee leave requests.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/50 border-b">
                <tr>
                  <th className="p-3 font-medium">Employee</th>
                  <th className="p-3 font-medium">Type</th>
                  <th className="p-3 font-medium">Dates</th>
                  <th className="p-3 font-medium">Duration</th>
                  <th className="p-3 font-medium">Reason</th>
                  <th className="p-3 font-medium">Status</th>
                  <th className="p-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((req) => (
                  <tr key={req.id} className="border-b last:border-0 hover:bg-muted/30">
                    <td className="p-3 font-medium">{req.firstName} {req.lastName}</td>
                    <td className="p-3">{req.leaveTypeName}</td>
                    <td className="p-3 whitespace-nowrap">{req.startDate} to {req.endDate}</td>
                    <td className="p-3 capitalize">
                      {req.durationType.replace('_', ' ')}
                      {req.durationType === 'hours' && ` (${req.hours}h)`}
                    </td>
                    <td className="p-3 max-w-xs truncate">{req.reason}</td>
                    <td className="p-3">
                      <Badge variant={
                        req.status === 'approved' ? 'default' :
                        req.status === 'rejected' ? 'destructive' :
                        'secondary'
                      }>
                        {req.status}
                      </Badge>
                    </td>
                    <td className="p-3">
                      {req.status === 'pending' ? (
                        <LeaveActionButtons requestId={req.id} />
                      ) : (
                        <span className="text-muted-foreground text-xs">Processed</span>
                      )}
                    </td>
                  </tr>
                ))}
                {requests.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-4 text-center text-muted-foreground">
                      No leave requests found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
