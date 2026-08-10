import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AddEmploymentTypeDialog } from '@/components/leave-config/add-employment-type-dialog';
import { DeleteActionButton } from '@/components/leave-config/delete-action-button';
import { deleteEmploymentType, getEmploymentTypes } from '@/actions/leave-settings';

export default async function EmployeeTypesPage() {
  const empTypes = await getEmploymentTypes();

  return (
    <div className="flex-1 space-y-4 p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Employee Types</h2>
          <p className="text-muted-foreground">
            Manage roles that dictate how system policies (like leave) apply to employees.
          </p>
        </div>
      </div>

      <Card className="mt-6 w-full">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Configured Types</CardTitle>
            <CardDescription>All employment categories active in the system.</CardDescription>
          </div>
          <AddEmploymentTypeDialog />
        </CardHeader>
        <CardContent>
          <table className="w-full text-sm text-left border rounded-md">
            <thead className="bg-muted/50 border-b">
              <tr>
                <th className="p-3 font-medium">Name</th>
                <th className="p-3 font-medium">Is Probationary</th>
                <th className="p-3 font-medium w-[100px] text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {empTypes.map(t => (
                <tr key={t.id} className="border-b last:border-0 hover:bg-muted/30">
                  <td className="p-3">{t.name}</td>
                  <td className="p-3">{t.isProbationary ? 'Yes' : 'No'}</td>
                  <td className="p-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <AddEmploymentTypeDialog initialData={t} />
                      <DeleteActionButton id={t.id} action={deleteEmploymentType} />
                    </div>
                  </td>
                </tr>
              ))}
              {empTypes.length === 0 && <tr><td colSpan={3} className="p-3 text-center">No records.</td></tr>}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
