"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { Building2, ChevronRight, Copy, GitBranch, KeyRound, ShieldCheck, ShieldOff, Users } from "lucide-react";
import { toast } from "sonner";
import { HoverCard } from "radix-ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { api, apiAll, errorText } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { OwnerRow, StaffUser, Tenant } from "@/lib/types";
import { useLoad } from "@/lib/use-load";
import { cn } from "@/lib/utils";
import { ApexDataTable } from "@/components/apex/layout/ApexDataTable";
import { ApexPageHeader } from "@/components/apex/layout/ApexPageHeader";
import { ApexPanel } from "@/components/apex/layout/ApexPanel";
import { ApexErrorAlert } from "@/components/apex/layout/ApexErrorAlert";
import { ApexEmptyState } from "@/components/apex/layout/ApexEmptyState";
import { ApexTableSkeleton } from "@/components/apex/layout/ApexTableSkeleton";
import { StatusBadge } from "@/components/console/common";

type UserLine = { key: string; username: string; name: string; role: string; active: boolean; owner: boolean; ownerId?: number };
type BranchBucket = { tenant: Tenant; users: UserLine[] };
type Group = {
  key: string;
  name: string;
  logo: string;
  branches: BranchBucket[];
  owners: UserLine[];
  userCount: number;
  disabled: number;
  roles: string[];
  standing: string;
};

const title = (s: string) => s.replace(/[_\s]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
const STANDING_RANK = ["locked", "suspended", "pending", "active"];

function standing(branches: BranchBucket[]) {
  const set = new Set(branches.map((b) => b.tenant.status));
  return STANDING_RANK.find((s) => set.has(s as Tenant["status"])) ?? "active";
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

function GroupAvatar({ g, size = "md" }: { g: Group; size?: "md" | "lg" }) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-white/5",
        size === "lg" ? "size-14 rounded-2xl" : "size-10",
      )}
    >
      {g.logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={g.logo} alt="" className="h-full w-full object-cover" />
      ) : (
        <Building2 className={cn("text-[oklch(0.82_0.05_85)]", size === "lg" ? "size-6" : "size-4.5")} />
      )}
    </span>
  );
}

function LoginPill({ disabled }: { disabled: number }) {
  return disabled ? (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/20 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-100">
      <ShieldOff className="size-3" /> {disabled} disabled
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-200">
      <ShieldCheck className="size-3" /> All enabled
    </span>
  );
}

function Tile({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/3 px-3.5 py-3">
      <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function RoleChips({ roles, max = 3 }: { roles: string[]; max?: number }) {
  if (roles.length === 0) return <span className="text-xs text-muted-foreground">—</span>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {roles.slice(0, max).map((r) => (
        <Badge key={r} variant="outline" className="border-white/10 bg-white/5 text-[11px] font-medium">
          {r}
        </Badge>
      ))}
      {roles.length > max ? <Badge variant="outline" className="border-white/10 bg-white/5 text-[11px]">+{roles.length - max}</Badge> : null}
    </div>
  );
}

/** Tenant cell: avatar, name and summary line. Hover for a preview (with the detail button), click for the sheet. */
function GroupCell({ g, onOpen }: { g: Group; onOpen: () => void }) {
  return (
    <HoverCard.Root openDelay={220} closeDelay={120}>
      <HoverCard.Trigger asChild>
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Details for ${g.name}`}
          className="group/detail -mx-3 -my-3.5 flex w-[calc(100%+1.5rem)] cursor-pointer items-center justify-between gap-2 px-3 py-3.5 text-left outline-none transition-colors hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          <span className="flex min-w-0 items-center gap-3">
            <GroupAvatar g={g} />
            <span className="min-w-0">
              <span className="block max-w-56 truncate font-medium">{g.name}</span>
              <span className="block text-xs text-muted-foreground">
                {g.branches.length} branch{g.branches.length === 1 ? "" : "es"} · {g.userCount} user{g.userCount === 1 ? "" : "s"}
              </span>
            </span>
          </span>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover/detail:opacity-70" />
        </button>
      </HoverCard.Trigger>
      <HoverCard.Portal>
        <HoverCard.Content side="bottom" align="start" sideOffset={6} collisionPadding={12} className="apex-panel-surface z-50 w-80 overflow-hidden rounded-2xl border-2 p-0 shadow-2xl animate-in fade-in zoom-in-95">
          <div className="h-1 bg-linear-to-r from-[oklch(0.78_0.08_85)] via-[oklch(0.65_0.1_195)] to-[oklch(0.62_0.1_300)]" />
          <div className="space-y-4 p-4">
            <div className="flex items-start gap-3">
              <GroupAvatar g={g} size="lg" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="truncate text-base font-semibold leading-tight">{g.name}</p>
                <StatusBadge status={g.standing} />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Tile label="Branches" value={g.branches.length} />
              <Tile label="Users" value={g.userCount} />
              <Tile label="Disabled" value={g.disabled} />
            </div>
            <div className="space-y-1.5">
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                <GitBranch className="h-3 w-3" /> Branches
              </p>
              <ul className="space-y-1">
                {g.branches.slice(0, 4).map((b) => (
                  <li key={b.tenant.id} className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate">{b.tenant.name}</span>
                    <span className="shrink-0 text-muted-foreground">{b.users.length} users</span>
                  </li>
                ))}
                {g.branches.length > 4 ? <li className="text-[11px] text-muted-foreground">+{g.branches.length - 4} more</li> : null}
              </ul>
            </div>
            <div className="space-y-1.5">
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                <Users className="h-3 w-3" /> Roles
              </p>
              <RoleChips roles={g.roles} />
            </div>
            <Button size="sm" variant="outline" className="w-full" onClick={onOpen}>
              Open detail
            </Button>
          </div>
        </HoverCard.Content>
      </HoverCard.Portal>
    </HoverCard.Root>
  );
}

function UserRow({ u, onReset }: { u: UserLine; onReset?: (u: UserLine) => void }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-2.5">
      <span className="flex min-w-0 items-center gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[oklch(0.28_0.05_300)] text-[11px] font-semibold text-[oklch(0.86_0.1_300)] ring-1 ring-[oklch(0.6_0.1_300/0.3)]">
          {initials(u.name || u.username) || "?"}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium">{u.username}</span>
          <span className="block truncate text-xs text-muted-foreground">{u.name || "No name"}</span>
        </span>
      </span>
      <span className="flex flex-wrap items-center gap-2">
        <Badge variant="outline" className="border-white/10 bg-white/5 text-[11px] font-medium">
          {u.role}
        </Badge>
        <span className={cn("inline-flex items-center gap-1.5 text-xs", u.active ? "text-emerald-300" : "text-muted-foreground")}>
          <span className={cn("size-1.5 rounded-full", u.active ? "bg-emerald-400" : "bg-muted-foreground/60")} />
          {u.active ? "Enabled" : "Disabled"}
        </span>
        {onReset && u.owner ? (
          <Button size="xs" variant="outline" onClick={() => onReset(u)}>
            <KeyRound className="mr-1 h-3 w-3" /> Reset password
          </Button>
        ) : null}
      </span>
    </li>
  );
}

function DetailSheet({ g, onClose, canReset, onReset }: { g: Group; onClose: () => void; canReset: boolean; onReset: (u: UserLine) => void }) {
  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="apex-sheet-scroll w-full overflow-y-auto p-0 data-[side=right]:sm:max-w-xl">
        <div className="h-1 bg-linear-to-r from-[oklch(0.78_0.08_85)] via-[oklch(0.65_0.1_195)] to-[oklch(0.62_0.1_300)]" />
        <SheetHeader className="space-y-0 border-b border-white/8 px-6 pb-5 pt-5">
          <div className="flex items-start gap-4">
            <GroupAvatar g={g} size="lg" />
            <div className="min-w-0 space-y-2">
              <SheetTitle className="text-xl leading-tight">{g.name}</SheetTitle>
              <SheetDescription className="sr-only">Branches, users and roles, and the state of each login.</SheetDescription>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={g.standing} />
                <LoginPill disabled={g.disabled} />
              </div>
            </div>
          </div>
        </SheetHeader>
        <div className="space-y-6 px-6 py-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Tile label="Branches" value={g.branches.length} />
            <Tile label="Users" value={g.userCount} />
            <Tile label="Roles" value={g.roles.length} />
            <Tile label="Disabled" value={g.disabled} />
          </div>

          <section className="space-y-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Roles in use</p>
            <RoleChips roles={g.roles} max={12} />
          </section>

          <section className="space-y-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Owners</p>
            {g.owners.length ? (
              <ul className="divide-y divide-white/6 rounded-xl border border-white/10 bg-white/3 px-4">
                {g.owners.map((u) => (
                  <UserRow key={u.key} u={u} onReset={canReset ? onReset : undefined} />
                ))}
              </ul>
            ) : (
              <p className="rounded-xl border border-dashed border-white/10 bg-white/2 p-4 text-sm text-muted-foreground">No owner login yet. Create one from the tenant page.</p>
            )}
          </section>

          <section className="space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Branches and their users</p>
            {g.branches.map((b) => (
              <div key={b.tenant.id} className="rounded-xl border border-white/10 bg-white/3 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium">
                    <Link href={`/tenants/${b.tenant.tin}`} className="hover:text-primary">
                      {b.tenant.name}
                    </Link>{" "}
                    <span className="font-mono text-xs text-muted-foreground">TIN {b.tenant.tin}</span>
                  </p>
                  <StatusBadge status={b.tenant.status} />
                </div>
                {b.users.length === 0 ? (
                  <p className="mt-2 text-sm text-muted-foreground">No staff logins in this branch.</p>
                ) : (
                  <ul className="mt-1 divide-y divide-white/6">
                    {b.users.map((u) => (
                      <UserRow key={u.key} u={u} />
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export default function UsersPage() {
  const { can } = useAuth();
  const canStaff = can("staff");
  const canOwners = can("platform");
  const [open, setOpen] = useState<string | null>(null);
  const [reset, setReset] = useState<{ username: string; password: string } | null>(null);

  const { data, error, loading, reload } = useLoad(async () => {
    const tenants = can("tenants") ? await apiAll<Tenant>("/apex/tenants/") : [];
    const [owners, staffLists] = await Promise.all([
      canOwners ? apiAll<OwnerRow>("/apex/owners/") : Promise.resolve([] as OwnerRow[]),
      Promise.all(tenants.map((t) => (canStaff ? apiAll<StaffUser>("/staff/", { tenant: t.id }).catch(() => [] as StaffUser[]) : Promise.resolve([] as StaffUser[])))),
    ]);
    return { tenants, owners, staffLists };
  }, [can]);

  const groups = useMemo<Group[]>(() => {
    if (!data) return [];
    const map = new Map<string, Group>();
    data.tenants.forEach((t, i) => {
      const key = t.owner_group != null ? `g${t.owner_group}` : `t${t.id}`;
      const g = map.get(key) ?? { key, name: t.owner_group_name || t.name, logo: t.logo_url, branches: [], owners: [], userCount: 0, disabled: 0, roles: [], standing: "active" };
      const users: UserLine[] = (data.staffLists[i] ?? []).map((u) => ({
        key: `s${u.id}`,
        username: u.username,
        name: [u.first_name, u.last_name].filter(Boolean).join(" "),
        role: u.custom_role_name ?? title(u.role),
        active: u.is_active,
        owner: false,
      }));
      g.branches.push({ tenant: t, users });
      if (!g.logo && t.logo_url) g.logo = t.logo_url;
      map.set(key, g);
    });
    for (const o of data.owners) {
      const gid = o.owner_group?.id;
      const g = gid != null ? map.get(`g${gid}`) : undefined;
      if (g) g.owners.push({ key: `o${o.id}`, username: o.username, name: o.name, role: "Owner", active: o.is_active, owner: true, ownerId: o.id });
    }
    for (const g of map.values()) {
      const all = [...g.owners, ...g.branches.flatMap((b) => b.users)];
      g.userCount = all.length;
      g.disabled = all.filter((u) => !u.active).length;
      g.roles = [...new Set(all.map((u) => u.role))].sort();
      g.standing = standing(g.branches);
    }
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [data]);

  const opened = groups.find((g) => g.key === open) ?? null;

  const columns = useMemo<ColumnDef<Group>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Tenant",
        meta: { label: "Tenant" },
        cell: ({ row }) => <GroupCell g={row.original} onOpen={() => setOpen(row.original.key)} />,
      },
      {
        id: "branches",
        header: "Branches",
        meta: { label: "Branches", className: "align-middle" },
        accessorFn: (g) => g.branches.length,
        cell: ({ row }) => (
          <span className="inline-flex items-center gap-1.5 tabular-nums text-muted-foreground">
            <GitBranch className="size-3.5" /> {row.original.branches.length}
          </span>
        ),
      },
      {
        id: "users",
        header: "Users",
        meta: { label: "Users", className: "align-middle" },
        accessorFn: (g) => g.userCount,
        cell: ({ row }) => (
          <span className="inline-flex items-center gap-1.5 tabular-nums text-muted-foreground">
            <Users className="size-3.5" /> {row.original.userCount}
          </span>
        ),
      },
      {
        id: "login",
        header: "Login",
        meta: { label: "Login", className: "align-middle whitespace-nowrap" },
        accessorFn: (g) => g.disabled,
        cell: ({ row }) => <LoginPill disabled={row.original.disabled} />,
      },
      {
        id: "roles",
        header: "Roles",
        meta: { label: "Roles", className: "align-middle" },
        accessorFn: (g) => g.roles.join(" "),
        cell: ({ row }) => <RoleChips roles={row.original.roles} max={2} />,
      },
      {
        id: "standing",
        header: "Standing",
        meta: { label: "Standing", className: "align-middle" },
        accessorFn: (g) => g.standing,
        cell: ({ row }) => <StatusBadge status={row.original.standing} />,
      },
    ],
    [],
  );

  async function doReset(u: UserLine) {
    if (u.ownerId == null) return;
    try {
      const r = await api<{ username: string; temporary_password: string }>(`/apex/owners/${u.ownerId}/reset-password/`, { method: "POST" });
      setReset({ username: r.username, password: r.temporary_password });
      reload();
    } catch (e) {
      toast.error(errorText(e));
    }
  }

  return (
    <div className="space-y-6">
      <ApexPageHeader title="Tenant users" description="One row per tenant. Hover for a preview, open for its branches, users, roles and login state." />
      {error ? <ApexErrorAlert message={error} /> : null}
      <ApexPanel contentClassName="p-4 sm:p-6">
        {loading && !data ? (
          <ApexTableSkeleton cols={6} />
        ) : groups.length === 0 ? (
          <ApexEmptyState icon={Users} title="No tenants yet" description="Tenants and their users appear here once a gym is created." />
        ) : (
          <ApexDataTable data={groups} columns={columns} noun="tenants" pageSize={10} showToolbar searchPlaceholder="Search tenant, role…" />
        )}
      </ApexPanel>

      {opened ? <DetailSheet g={opened} onClose={() => setOpen(null)} canReset={canOwners && can("platform", "edit")} onReset={doReset} /> : null}

      <Dialog open={Boolean(reset)} onOpenChange={(o) => !o && setReset(null)}>
        <DialogContent className="apex-panel-surface">
          <DialogHeader>
            <DialogTitle>Temporary password</DialogTitle>
            <DialogDescription>Shown once. {reset?.username} must change it at the next sign-in.</DialogDescription>
          </DialogHeader>
          <div className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-black/20 px-3 py-2 font-mono text-sm">
            <span>{reset?.password}</span>
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label="Copy password"
              onClick={() => {
                void navigator.clipboard.writeText(reset?.password ?? "");
                toast.success("Copied");
              }}
            >
              <Copy className="h-4 w-4" />
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
