import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { db } from '@/db';
import { leaveTypes, leaveRequests } from '@/db/schema';
import { applyForLeave } from '@/actions/leave';
import { auth } from '../../../../auth';
import { eq, desc } from 'drizzle-orm';
import { format } from 'date-fns';

export default async function LeavePage() {
  const session = await auth();
  
  // Dummy fallback
  let types: { id: string, name: string }[] = [];
  let history: any[] = [];
  
  if (session?.user?.employeeId) {
    try {
      types = await db.select().from(leaveTypes);
      history = await db.select().from(leaveRequests)
        .where(eq(leaveRequests.employeeId, session.user.employeeId))
        .orderBy(desc(leaveRequests.createdAt))
        .limit(10);
    } catch(e) {
        // Ignored if db not connected for prototype view
    }
  }

  // Fallback if no DB types seeded yet
  if (types.length === 0) {
    types = [
        { id: 'casual', name: 'Casual Leave' },
        { id: 'annual', name: 'Annual Leave' },
        { id: 'sick', name: 'Sick Leave' }
    ];
  }

  return (
    <div className="flex flex-col gap-6 max-w-2xl mx-auto w-full">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Leave Management</h1>
        <p className="text-muted-foreground mt-1">Apply for leave and track your history.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Apply for Leave</CardTitle>
          <CardDescription>Fill out the form below to submit a leave request.</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={async (formData) => {
            'use server';
            await applyForLeave(formData);
          }} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="leaveTypeId" className="text-sm font-medium">Leave Type</label>
              <select 
                id="leaveTypeId" 
                name="leaveTypeId" 
                className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                required
              >
                <option value="">Select a leave type</option>
                {types.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label htmlFor="startDate" className="text-sm font-medium">Start Date</label>
                <Input type="date" id="startDate" name="startDate" required />
              </div>
              <div className="space-y-2">
                <label htmlFor="endDate" className="text-sm font-medium">End Date</label>
                <Input type="date" id="endDate" name="endDate" required />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="reason" className="text-sm font-medium">Reason</label>
              <Input type="text" id="reason" name="reason" placeholder="Briefly describe your reason" required />
            </div>

            <Button type="submit" className="w-full">Submit Request</Button>
          </form>
        </CardContent>
      </Card>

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
                    <p className="font-medium">{req.startDate} to {req.endDate}</p>
                    <p className="text-sm text-muted-foreground">{req.reason}</p>
                  </div>
                  <div className={`px-2 py-1 rounded text-xs font-medium ${
                    req.status === 'approved' ? 'bg-green-100 text-green-800' :
                    req.status === 'rejected' ? 'bg-red-100 text-red-800' :
                    'bg-yellow-100 text-yellow-800'
                  }`}>
                    {req.status.toUpperCase()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
