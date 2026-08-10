import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AddEmploymentTypeDialog } from '@/components/leave-config/add-employment-type-dialog';
import { AddLeaveTypeDialog } from '@/components/leave-config/add-leave-type-dialog';
import { AddLeavePolicyDialog } from '@/components/leave-config/add-leave-policy-dialog';
import { AddHolidayDialog } from '@/components/leave-config/add-holiday-dialog';
import { DeleteActionButton } from '@/components/leave-config/delete-action-button';
import { 
  deleteEmploymentType, deleteLeaveType, deleteLeavePolicy, deleteHoliday,
  getEmploymentTypes, getLeaveTypes, getLeavePolicies, getHolidays
} from '@/actions/leave-settings';

export default async function LeaveSettingsPage() {
  const empTypes = await getEmploymentTypes();
  const lTypes = await getLeaveTypes();
  const policies = await getLeavePolicies();
  const holidays = await getHolidays();

  return (
    <div className="flex-1 space-y-4 p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Leave Configuration</h2>
          <p className="text-muted-foreground">
            Manage employment types, leave types, and their accrual policies.
          </p>
        </div>
      </div>

      <Tabs defaultValue="types" className="w-full">
        <TabsList className="grid w-full grid-cols-3 max-w-2xl">
          <TabsTrigger value="types">Leave Types</TabsTrigger>
          <TabsTrigger value="policies">Policies Matrix</TabsTrigger>
          <TabsTrigger value="holidays">Holidays</TabsTrigger>
        </TabsList>


        <TabsContent value="types" className="mt-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Leave Types</CardTitle>
                <CardDescription>Global leave categories available in the system.</CardDescription>
              </div>
              <AddLeaveTypeDialog />
            </CardHeader>
            <CardContent>
              <table className="w-full text-sm text-left border rounded-md">
                <thead className="bg-muted/50 border-b">
                  <tr>
                    <th className="p-3 font-medium">Code</th>
                    <th className="p-3 font-medium">Name</th>
                    <th className="p-3 font-medium">Paid</th>
                    <th className="p-3 font-medium">Needs Document</th>
                    <th className="p-3 font-medium w-[100px] text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {lTypes.map(t => (
                    <tr key={t.id} className="border-b last:border-0 hover:bg-muted/30">
                      <td className="p-3 font-medium">{t.code}</td>
                      <td className="p-3">{t.name}</td>
                      <td className="p-3">{t.countsAsPaid ? 'Yes' : 'No'}</td>
                      <td className="p-3">{t.requiresDocument ? 'Yes' : 'No'}</td>
                      <td className="p-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <AddLeaveTypeDialog initialData={t} />
                          <DeleteActionButton id={t.id} action={deleteLeaveType} />
                        </div>
                      </td>
                    </tr>
                  ))}
                  {lTypes.length === 0 && <tr><td colSpan={5} className="p-3 text-center">No records.</td></tr>}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="policies" className="mt-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Leave Policy Matrix</CardTitle>
                <CardDescription>Rules defining how much leave each employment type gets.</CardDescription>
              </div>
              <AddLeavePolicyDialog employmentTypes={empTypes} leaveTypes={lTypes} />
            </CardHeader>
            <CardContent>
              <table className="w-full text-sm text-left border rounded-md">
                <thead className="bg-muted/50 border-b">
                  <tr>
                    <th className="p-3 font-medium">Emp. Type</th>
                    <th className="p-3 font-medium">Leave Type</th>
                    <th className="p-3 font-medium">Accrual Mode</th>
                    <th className="p-3 font-medium">Amount</th>
                    <th className="p-3 font-medium">Carry Forward</th>
                    <th className="p-3 font-medium">Max C.F.</th>
                    <th className="p-3 font-medium">Forfeits on Change</th>
                    <th className="p-3 font-medium w-[100px] text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {policies.map(p => (
                    <tr key={p.id} className="border-b last:border-0 hover:bg-muted/30">
                      <td className="p-3 font-medium">{p.employmentTypeName}</td>
                      <td className="p-3 font-medium">{p.leaveTypeName}</td>
                      <td className="p-3 capitalize">{p.accrualType.replace('_', ' ')}</td>
                      <td className="p-3">{p.amount}</td>
                      <td className="p-3">{p.carryForwardAllowed ? 'Yes' : 'No'}</td>
                      <td className="p-3">{p.maxCarryForward > 0 ? p.maxCarryForward : 'Unlimited'}</td>
                      <td className="p-3">{p.forfeitsOnTypeChange ? 'Yes' : 'No'}</td>
                      <td className="p-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <AddLeavePolicyDialog employmentTypes={empTypes} leaveTypes={lTypes} initialData={p} />
                          <DeleteActionButton id={p.id} action={deleteLeavePolicy} />
                        </div>
                      </td>
                    </tr>
                  ))}
                  {policies.length === 0 && <tr><td colSpan={8} className="p-3 text-center">No policies defined.</td></tr>}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="holidays" className="mt-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Holiday Calendar</CardTitle>
                <CardDescription>Define public and company holidays.</CardDescription>
              </div>
              <AddHolidayDialog />
            </CardHeader>
            <CardContent>
              <table className="w-full text-sm text-left border rounded-md">
                <thead className="bg-muted/50 border-b">
                  <tr>
                    <th className="p-3 font-medium">Date</th>
                    <th className="p-3 font-medium">Name</th>
                    <th className="p-3 font-medium">Type</th>
                    <th className="p-3 font-medium">Optional Work</th>
                    <th className="p-3 font-medium w-[100px] text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {holidays.map(h => (
                    <tr key={h.id} className="border-b last:border-0 hover:bg-muted/30">
                      <td className="p-3 font-medium">{h.date}</td>
                      <td className="p-3">{h.name}</td>
                      <td className="p-3 capitalize">{h.type}</td>
                      <td className="p-3">{h.optional ? 'Yes' : 'No'}</td>
                      <td className="p-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <AddHolidayDialog initialData={h} />
                          <DeleteActionButton id={h.id} action={deleteHoliday} />
                        </div>
                      </td>
                    </tr>
                  ))}
                  {holidays.length === 0 && <tr><td colSpan={5} className="p-3 text-center">No holidays defined.</td></tr>}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
