'use client';

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  SidebarRail,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { LayoutDashboard, Users, Calendar, Clock, FileText, Settings, LogOut, ChevronUp, Settings2 } from "lucide-react";
import Link from "next/link";
import { logout } from "@/actions/auth";

interface DashboardLayoutProps {
  children: React.ReactNode;
  role?: "admin" | "employee";
  settings?: any;
  user?: { name: string, email: string, initials: string };
}

export function DashboardLayout({ children, role = "employee", settings, user }: DashboardLayoutProps) {
  const isAdmin = role === "admin";
  
  const navItems = isAdmin ? [
    { title: "Dashboard", icon: LayoutDashboard, url: "/admin/dashboard" },
    { title: "Employees", icon: Users, url: "/admin/employees" },
    { title: "Attendance", icon: Clock, url: "/admin/attendance" },
    { title: "Live Attendance", icon: Clock, url: "/admin/attendance/live" },
    { title: "Leave Requests", icon: Calendar, url: "/admin/leave" },
    { title: "Payroll", icon: FileText, url: "/admin/payroll" },
    { title: "Settings", icon: Settings, url: "/admin/settings" },
    { title: "Attendance Settings", icon: Settings2, url: "/admin/settings/attendance" },
  ] : [
    { title: "Dashboard", icon: LayoutDashboard, url: "/dashboard" },
    { title: "My Attendance", icon: Clock, url: "/my-attendance" },
    { title: "My Leave", icon: Calendar, url: "/my-leave" },
    { title: "My Payslips", icon: FileText, url: "/my-payslips" },
  ];

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader className="h-14 flex items-center justify-center border-b px-4 gap-2">
          {settings?.logoBase64 && (
            <img src={settings.logoBase64} alt="Logo" className="h-6 w-6 object-contain" />
          )}
          <span className="font-semibold text-lg tracking-tight w-full truncate">
            {settings?.companyName || "HRM Platform"}
          </span>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Menu</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {navItems.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton render={<Link href={item.url} />}>
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              <DropdownMenu>
                <DropdownMenuTrigger render={
                  <SidebarMenuButton className="h-12 w-full justify-between">
                    <div className="flex items-center gap-2">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src="" />
                        <AvatarFallback>{user?.initials || 'U'}</AvatarFallback>
                      </Avatar>
                      <div className="flex flex-col items-start text-sm">
                        <span className="font-medium truncate max-w-[120px]">{user?.name || 'User'}</span>
                        <span className="text-xs text-muted-foreground truncate">{user?.email || (isAdmin ? 'Admin' : 'Employee')}</span>
                      </div>
                    </div>
                    <ChevronUp className="h-4 w-4 text-muted-foreground" />
                  </SidebarMenuButton>
                } />
                <DropdownMenuContent side="top" className="w-[--radix-popper-anchor-width]">
                  <DropdownMenuItem>
                    <Settings className="mr-2 h-4 w-4" />
                    <span>Account Settings</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem className="text-destructive focus:bg-destructive/10 focus:text-destructive" onClick={async () => await logout()}>
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Log out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>
      <main className="flex-1 flex flex-col min-h-screen w-full overflow-hidden bg-background">
        <header className="h-14 border-b flex items-center px-4 shrink-0 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <SidebarTrigger />
          <div className="ml-auto">
            {/* Header Right Content */}
          </div>
        </header>
        <div className="flex-1 overflow-auto">
          <div className="w-full h-full">
            {children}
          </div>
        </div>
      </main>
    </SidebarProvider>
  );
}
