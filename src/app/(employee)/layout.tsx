import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { getOrganizationSettings } from "@/actions/settings";
import { auth } from "../../../auth";
import { db } from "@/db";
import { employees } from "@/db/schema";
import { eq } from "drizzle-orm";

export default async function EmployeeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = await getOrganizationSettings();
  const session = await auth();
  
  let userInfo = { name: 'Employee', email: session?.user?.email || '', initials: 'E' };
  
  if (session?.user?.employeeId) {
    const profile = await db.select().from(employees).where(eq(employees.id, session.user.employeeId)).limit(1);
    if (profile.length > 0) {
      userInfo = {
        name: `${profile[0].firstName} ${profile[0].lastName}`,
        email: session.user.email || '',
        initials: `${profile[0].firstName[0]}${profile[0].lastName[0]}`.toUpperCase()
      };
    }
  }

  return <DashboardLayout role="employee" settings={settings} user={userInfo}>{children}</DashboardLayout>;
}
