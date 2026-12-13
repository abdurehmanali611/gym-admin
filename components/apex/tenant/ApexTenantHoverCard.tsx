"use client";

import type { ReactNode } from "react";
import { HoverCard } from "radix-ui";
import { GitBranch, Users } from "lucide-react";
import { apiAll } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { StaffUser, Tenant } from "@/lib/types";
import { useLoad } from "@/lib/use-load";
import { StatusBadge } from "@/components/console/common";

function Body({ tenant, all }: { tenant: Tenant; all: Tenant[] }) {
  const { can } = useAuth();
  const staff = useLoad(() => (can("staff") ? apiAll<StaffUser>("/staff/", { tenant: tenant.id }) : Promise.resolve([] as StaffUser[])), [tenant.id]);
  const branches = all.filter((t) => t.owner_group != null && t.owner_group === tenant.owner_group);
  const users = staff.data ?? [];
  return (
    <div className="space-y-3 text-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-semibold text-foreground">{tenant.name}</p>
          <p className="font-mono text-[11px] text-muted-foreground">TIN {tenant.tin}</p>
        </div>
        <StatusBadge status={tenant.status} />
      </div>
      <div>
        <p className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          <GitBranch className="h-3 w-3" /> Branches ({branches.length || 1})
        </p>
        <ul className="space-y-1">
          {(branches.length ? branches : [tenant]).slice(0, 4).map((b) => (
            <li key={b.id} className="flex items-center justify-between gap-2 text-xs">
              <span className="truncate">{b.name}</span>
              <StatusBadge status={b.status} />
            </li>
          ))}
        </ul>
      </div>
      <div>
        <p className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          <Users className="h-3 w-3" /> Users and roles
        </p>
        {!can("staff") ? (
          <p className="text-xs text-muted-foreground">No access to user accounts.</p>
        ) : staff.loading && !staff.data ? (
          <p className="text-xs text-muted-foreground">Loading…</p>
        ) : users.length === 0 ? (
          <p className="text-xs text-muted-foreground">No staff logins yet.</p>
        ) : (
          <ul className="space-y-1">
            {users.slice(0, 5).map((u) => (
              <li key={u.id} className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate">{u.username}</span>
                <span className="shrink-0 text-muted-foreground">
                  {u.custom_role_name ?? u.role.replace(/_/g, " ")}
                  {u.is_active ? "" : " · disabled"}
                </span>
              </li>
            ))}
            {users.length > 5 ? <li className="text-[11px] text-muted-foreground">+{users.length - 5} more</li> : null}
          </ul>
        )}
      </div>
    </div>
  );
}

/** Hover a tenant name to preview its branches, users, roles and their state. */
export function ApexTenantHoverCard({ tenant, all, children }: { tenant: Tenant; all: Tenant[]; children: ReactNode }) {
  return (
    <HoverCard.Root openDelay={250} closeDelay={80}>
      <HoverCard.Trigger asChild>{children}</HoverCard.Trigger>
      <HoverCard.Portal>
        <HoverCard.Content
          side="bottom"
          align="start"
          sideOffset={8}
          className="apex-panel-surface z-50 w-80 rounded-xl border-2 p-4 shadow-2xl animate-in fade-in zoom-in-95"
        >
          <Body tenant={tenant} all={all} />
        </HoverCard.Content>
      </HoverCard.Portal>
    </HoverCard.Root>
  );
}
