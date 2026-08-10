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
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarTrigger,
  SidebarRail,
} from "@/components/ui/sidebar";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { LayoutDashboard, Users, Calendar, Clock, FileText, Settings, LogOut, ChevronUp, ChevronRight } from "lucide-react";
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
    { 
      title: "Employees", 
      icon: Users,
      items: [
        { title: "Employee Types", url: "/admin/employees/types" },
        { title: "Employees", url: "/admin/employees" },
      ]
    },
    { 
      title: "Leave", 
      icon: Calendar,
      items: [
        { title: "Leave Requests", url: "/admin/leave" },
        { title: "Leave Configs", url: "/admin/settings/leave" },
      ]
    },
    { 
      title: "Attendance", 
      icon: Clock,
      items: [
        { title: "Attendance Log", url: "/admin/attendance" },
        { title: "Live Attendance", url: "/admin/attendance/live" },
        { title: "Attendance Settings", url: "/admin/settings/attendance" },
      ]
    },
    { 
      title: "Payroll", 
      icon: FileText,
      items: [
        { title: "Payroll Configs", url: "/admin/settings/payroll" },
        { title: "Paysheets", url: "/admin/payroll" },
        { title: "Payroll Logs", url: "/admin/payroll/logs" },
      ]
    },
    { title: "System Settings", icon: Settings, url: "/admin/settings" },
  ] : [
    { title: "Dashboard", icon: LayoutDashboard, url: "/dashboard" },
    { title: "My Attendance", icon: Clock, url: "/attendance" },
    { title: "My Leave", icon: Calendar, url: "/leave" },
    { title: "My Payslips", icon: FileText, url: "/payslips" },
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
                  item.items ? (
                    <Collapsible key={item.title} className="group/collapsible">
                      <SidebarMenuItem>
                        <CollapsibleTrigger
                          render={
                            <SidebarMenuButton>
                              <div className="flex flex-1 items-center gap-2 overflow-hidden">
                                <item.icon className="h-4 w-4 shrink-0" />
                                <span className="truncate">{item.title}</span>
                              </div>
                              <ChevronRight className="h-4 w-4 shrink-0 transition-transform group-data-[state=open]/collapsible:rotate-90" />
                            </SidebarMenuButton>
                          }
                        />
                        <CollapsibleContent>
                          <SidebarMenuSub>
                            {item.items.map((subItem) => (
                              <SidebarMenuSubItem key={subItem.title}>
                                <SidebarMenuSubButton render={<Link href={subItem.url} />}>
                                  <span>{subItem.title}</span>
                                </SidebarMenuSubButton>
                              </SidebarMenuSubItem>
                            ))}
                          </SidebarMenuSub>
                        </CollapsibleContent>
                      </SidebarMenuItem>
                    </Collapsible>
                  ) : (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton render={<Link href={item.url!} />}>
                        <item.icon className="h-4 w-4" />
                        <span>{item.title}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )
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
