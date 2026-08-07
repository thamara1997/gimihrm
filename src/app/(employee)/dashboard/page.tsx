import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function EmployeeDashboardPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Welcome back, John</h1>
        <p className="text-muted-foreground mt-1">Here is a quick overview of your attendance and leave balance.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Leave Balance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">14 <span className="text-sm font-normal text-muted-foreground">Days</span></div>
            <p className="text-xs text-muted-foreground mt-1">Annual & Casual</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Attendance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">On Time</div>
            <p className="text-xs text-muted-foreground mt-1">Checked in at 08:54 AM</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Next Holiday</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Sep 15</div>
            <p className="text-xs text-muted-foreground mt-1">Binara Full Moon Poya Day</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
