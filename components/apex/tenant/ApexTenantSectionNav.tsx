"use client";

import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  CreditCard,
  GitBranch,
  Layers3,
  Receipt,
  Settings2,
  Shield,
  UserCircle2,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type TenantTabId =
  | "reports"
  | "payments"
  | "access"
  | "billing"
  | "modules"
  | "staff"
  | "branches"
  | "owner";

export type TenantSection = {
  id: TenantTabId;
  label: string;
  icon: LucideIcon;
  description: string;
  /** Only shown while viewing the tenant's main branch. */
  mainOnly?: boolean;
};

export const TENANT_TABS: TenantSection[] = [
  {
    id: "reports",
    label: "Reports",
    icon: BarChart3,
    description: "Health, charts, and property analytics",
  },
  {
    id: "payments",
    label: "Payments",
    icon: CreditCard,
    description: "Approvals and payment history",
  },
  {
    id: "access",
    label: "Access",
    icon: Shield,
    description: "Suspend, ban, and account control",
  },
  {
    id: "billing",
    label: "Billing",
    icon: Settings2,
    description: "Fees, trial, and billing notes",
  },
  {
    id: "modules",
    label: "Modules",
    icon: Layers3,
    description: "Enabled product modules",
  },

  {
    id: "staff",
    label: "Staff",
    icon: Users,
    description: "Staff accounts and login control",
  },
  {
    id: "branches",
    label: "Branches",
    icon: GitBranch,
    description: "Every branch of this tenant and its state",
    mainOnly: true,
  },
  {
    id: "owner",
    label: "Owner",
    icon: UserCircle2,
    description: "Portfolio owner linkage",
    mainOnly: true,
  },
];

export function ApexTenantSectionNav({
  value,
  onValueChange,
  className,
  isMain = true,
}: {
  value: TenantTabId;
  onValueChange: (id: TenantTabId) => void;
  className?: string;
  /** The Branches and Owner tabs only belong to the main branch. */
  isMain?: boolean;
}) {
  const tabs = TENANT_TABS.filter((t) => isMain || !t.mainOnly);
  const active = tabs.find((t) => t.id === value) ?? tabs[0];
  // With fewer tabs (a satellite branch) spread them across the full width instead of leaving a gap.
  const stretch = tabs.length <= 6;

  return (
    <div className={cn("space-y-3", className)}>
      <nav
        aria-label="Tenant sections"
        className="apex-tenant-nav sticky top-15 z-5 -mx-1 overflow-x-auto px-1"
      >
        <div className={cn("apex-tenant-tab-track gap-1 p-1.5", stretch ? "flex w-full min-w-max" : "inline-flex min-w-full sm:min-w-0")}>
          {tabs.map((section) => {
            const Icon = section.icon;
            const isActive = section.id === value;
            return (
              <button
                key={section.id}
                type="button"
                onClick={() => onValueChange(section.id)}
                aria-pressed={isActive}
                className={cn(
                  "apex-tenant-nav-link group relative inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200",
                  stretch && "flex-1 shrink justify-center",
                  isActive
                    ? "apex-tenant-nav-link-active text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0 transition-colors",
                    isActive
                      ? "text-[oklch(0.82_0.06_85)]"
                      : "text-muted-foreground group-hover:text-foreground/80",
                  )}
                />
                <span>{section.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
      <div className="flex items-center gap-2 px-1">
        <Receipt className="h-3.5 w-3.5 text-[oklch(0.72_0.06_85)]" />
        <p className="text-xs text-muted-foreground">{active.description}</p>
      </div>
    </div>
  );
}
