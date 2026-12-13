import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Building2,
  CreditCard,
  FileText,
  HandCoins,
  LayoutDashboard,
  LifeBuoy,
  Tags,
  UserPlus,
  Users,
} from "lucide-react";
import type { DashboardSummary } from "@/lib/apex/dashboard-context";

export type ApexNavBadgeKey = keyof Pick<
  DashboardSummary,
  "pendingSetupPayments" | "pendingYearlyPayments" | "newSignups" | "inactiveTenants" | "unreadSupport"
>;

export type ApexNavItem = {
  id: string;
  href: string;
  label: string;
  icon: LucideIcon;
  matchPrefix?: boolean;
  badgeKey?: ApexNavBadgeKey;
  /** [module, action] the signed-in user must hold. */
  needs?: [string, string];
};

export const APEX_MAIN_NAV: ApexNavItem[] = [
  { id: "overview", href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { id: "reports", href: "/reports", label: "Analytics", icon: BarChart3, matchPrefix: true, needs: ["reports", "view"] },
  { id: "tenants", href: "/tenants", label: "All tenants", icon: Building2, matchPrefix: true, needs: ["tenants", "view"] },
  { id: "users", href: "/users", label: "Tenant users", icon: Users, matchPrefix: true, needs: ["staff", "view"] },
];

export const APEX_MONITORING_NAV: ApexNavItem[] = [
  { id: "pricing", href: "/pricing", label: "Pricing catalog", icon: Tags, needs: ["tenants", "view"] },
  { id: "sales-agents", href: "/agents", label: "Sales Agents", icon: HandCoins, matchPrefix: true, needs: ["agents", "view"] },
  { id: "audit", href: "/audit", label: "Audit log", icon: FileText, matchPrefix: true, needs: ["audit", "view"] },
];

export const APEX_ACTION_NAV: ApexNavItem[] = [
  { id: "setup-payments", href: "/payments/setup", label: "Setup payments", icon: UserPlus, badgeKey: "pendingSetupPayments", needs: ["apex", "view"] },
  { id: "yearly-payments", href: "/payments/yearly", label: "Yearly payments", icon: CreditCard, badgeKey: "pendingYearlyPayments", needs: ["apex", "view"] },
  { id: "signups", href: "/leads", label: "New signups", icon: UserPlus, matchPrefix: true, badgeKey: "newSignups", needs: ["branches", "view"] },
  { id: "inactive-tenants", href: "/tenants?status=inactive", label: "Inactive Tenants", icon: Users, badgeKey: "inactiveTenants", needs: ["tenants", "view"] },
  { id: "support", href: "/support", label: "Gym chat", icon: LifeBuoy, matchPrefix: true, badgeKey: "unreadSupport", needs: ["support", "view"] },
];

export const APEX_ALL_NAV = [...APEX_MAIN_NAV, ...APEX_MONITORING_NAV, ...APEX_ACTION_NAV];

export function navAllowed(can: (m: string, a?: string) => boolean, item: ApexNavItem) {
  return !item.needs || can(item.needs[0], item.needs[1]);
}
