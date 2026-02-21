"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/stores/auth";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types";
import {
  LayoutDashboard, Rocket, Building2, GraduationCap, TrendingUp,
  BarChart3, Briefcase, FileText, Users, Shield, MessageSquare,
  Settings, Globe, ClipboardList, Landmark,
} from "lucide-react";

interface NavItem { label: string; href: string; icon: React.ElementType; roles: UserRole[] }

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, roles: ["PLATFORM_ADMIN","TENANT_ADMIN","STARTUP_OWNER","INVESTOR","REVIEWER","VIEWER"] },
  { label: "Tenants", href: "/dashboard/tenants", icon: Globe, roles: ["PLATFORM_ADMIN"] },
  { label: "Users", href: "/dashboard/users", icon: Users, roles: ["PLATFORM_ADMIN","TENANT_ADMIN"] },
  { label: "Startups", href: "/dashboard/startups", icon: Rocket, roles: ["PLATFORM_ADMIN","TENANT_ADMIN","STARTUP_OWNER","INVESTOR","REVIEWER","VIEWER"] },
  { label: "Companies", href: "/dashboard/companies", icon: Building2, roles: ["PLATFORM_ADMIN","TENANT_ADMIN","VIEWER"] },
  { label: "Programs", href: "/dashboard/programs", icon: GraduationCap, roles: ["PLATFORM_ADMIN","TENANT_ADMIN","STARTUP_OWNER","REVIEWER","VIEWER"] },
  { label: "Applications", href: "/dashboard/applications", icon: ClipboardList, roles: ["PLATFORM_ADMIN","TENANT_ADMIN","STARTUP_OWNER","REVIEWER"] },
  { label: "Investments", href: "/dashboard/investments", icon: TrendingUp, roles: ["PLATFORM_ADMIN","TENANT_ADMIN","STARTUP_OWNER","INVESTOR"] },
  { label: "Funds", href: "/dashboard/investments?tab=funds", icon: Landmark, roles: ["INVESTOR"] },
  { label: "Analytics", href: "/dashboard/analytics", icon: BarChart3, roles: ["PLATFORM_ADMIN","TENANT_ADMIN"] },
  { label: "Hiring", href: "/dashboard/hiring", icon: Briefcase, roles: ["PLATFORM_ADMIN","TENANT_ADMIN","STARTUP_OWNER"] },
  { label: "Pages", href: "/dashboard/pages", icon: FileText, roles: ["PLATFORM_ADMIN","TENANT_ADMIN","STARTUP_OWNER"] },
  { label: "Audit", href: "/dashboard/audit", icon: Shield, roles: ["PLATFORM_ADMIN","TENANT_ADMIN"] },
  { label: "Feedback", href: "/dashboard/feedback", icon: MessageSquare, roles: ["PLATFORM_ADMIN","TENANT_ADMIN","STARTUP_OWNER","INVESTOR","REVIEWER","VIEWER"] },
  { label: "Settings", href: "/dashboard/settings", icon: Settings, roles: ["PLATFORM_ADMIN","TENANT_ADMIN","STARTUP_OWNER","INVESTOR","REVIEWER","VIEWER"] },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user } = useAuth();
  const role = user?.role;

  const items = NAV_ITEMS.filter((item) => role && item.roles.includes(role));

  return (
    <aside className="hidden lg:flex flex-col w-64 border-r bg-card min-h-screen">
      <div className="p-6">
        <Link href="/dashboard" className="flex items-center gap-2 font-bold text-lg">
          <Rocket className="h-5 w-5 text-primary" />
          <span>IRIA Platform</span>
        </Link>
      </div>
      <nav className="flex-1 px-3 space-y-1">
        {items.map((item) => {
          const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href.split("?")[0]));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                active ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
