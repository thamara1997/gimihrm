import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { getOrganizationSettings } from "@/actions/settings";

export default async function EmployeeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = await getOrganizationSettings();
  return <DashboardLayout role="employee" settings={settings}>{children}</DashboardLayout>;
}
