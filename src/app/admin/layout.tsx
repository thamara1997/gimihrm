import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { getOrganizationSettings } from "@/actions/settings";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = await getOrganizationSettings();
  return <DashboardLayout role="admin" settings={settings}>{children}</DashboardLayout>;
}
