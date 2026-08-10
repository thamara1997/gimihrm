import { getEmployees, getManagers } from '@/actions/employees';
import { getOrganizationSettings } from '@/actions/settings';
import { getEmploymentTypes } from '@/actions/leave-settings';
import { EmployeeList } from './employee-list';

export default async function AdminEmployeesPage() {
  const employees = await getEmployees();
  const managers = await getManagers();
  const settings = await getOrganizationSettings();
  const empTypes = await getEmploymentTypes();

  return (
    <div className="flex flex-col gap-6 h-full w-full p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Employees</h1>
          <p className="text-muted-foreground mt-1">Manage your workforce, assign roles, and configure employment details.</p>
        </div>
      </div>

      <EmployeeList 
        employees={employees} 
        managers={managers} 
        departments={settings.departments || []} 
        employmentTypes={empTypes}
      />
    </div>
  );
}
