"use client";

import { Suspense, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Building2,
  ChevronRight,
  GitBranch,
  MapPin,
  Plus,
  ShieldOff,
} from "lucide-react";
import { HoverCard } from "radix-ui";
import type { ColumnDef } from "@tanstack/react-table";
import { apiAll } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { etb, fmtDate } from "@/lib/format";
import type { Agent, Tenant } from "@/lib/types";
import { useLoad } from "@/lib/use-load";
import { ApexPageLoader } from "@/components/apex/ApexPageLoader";
import { ApexDataTable } from "@/components/apex/layout/ApexDataTable";
import { ApexPageHeader } from "@/components/apex/layout/ApexPageHeader";
import { ApexPanel } from "@/components/apex/layout/ApexPanel";
import { ApexErrorAlert } from "@/components/apex/layout/ApexErrorAlert";
import { ApexFilterCombobox } from "@/components/apex/layout/ApexFilterCombobox";
import { ApexEmptyState } from "@/components/apex/layout/ApexEmptyState";
import { ApexTableSkeleton } from "@/components/apex/layout/ApexTableSkeleton";
import { StatusBadge } from "@/components/console/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useCreateTenantSheet } from "@/components/console/create-tenant-sheet";
import { ApexTenantListSummary } from "@/components/apex/tenant/ApexTenantListSummary";

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "pending", label: "Pending" },
  { value: "suspended", label: "Suspended" },
  { value: "locked", label: "Locked" },
  { value: "inactive", label: "Inactive (suspended or locked)" },
];

// The combobox lists every status except Inactive, which has its own menu item.
const FILTER_OPTIONS = STATUS_OPTIONS.filter((o) => o.value !== "inactive");

export default function TenantsPage() {
  return (
    <Suspense fallback={<ApexPageLoader label="Loading tenants…" />}>
      <TenantsContent />
    </Suspense>
  );
}

type TenantGroup = {
  key: string;
  name: string;
  main: Tenant;
  branches: Tenant[];
  standing: Tenant["status"];
  created: string;
};
const STANDING_RANK: Tenant["status"][] = [
  "locked",
  "suspended",
  "pending",
  "active",
];

function BranchTile({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/3 px-3.5 py-3">
      <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 text-xl font-semibold tabular-nums">{value}</p>
    </div>
  );
}

/** Branches cell: the count, a hover preview and a detail sheet listing every branch of the tenant. */
function BranchesCell({ g }: { g: TenantGroup }) {
  const [sheet, setSheet] = useState(false);
  const n = g.branches.length;
  const active = g.branches.filter((b) => b.status === "active").length;
  return (
    <>
      <HoverCard.Root openDelay={220} closeDelay={120}>
        <HoverCard.Trigger asChild>
          <button
            type="button"
            onClick={() => setSheet(true)}
            aria-label={`Branches of ${g.name}`}
            className="group/detail -mx-3 -my-3.5 flex w-[calc(100%+1.5rem)] cursor-pointer items-center gap-2 px-3 py-3.5 text-left outline-none transition-colors hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            <Badge
              variant="outline"
              className="gap-1.5 border-white/10 bg-white/5 font-medium"
            >
              <GitBranch className="size-3" />
              {n} branch{n === 1 ? "" : "es"}
            </Badge>
            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 transition-opacity group-hover/detail:opacity-70" />
          </button>
        </HoverCard.Trigger>
        <HoverCard.Portal>
          <HoverCard.Content
            side="bottom"
            align="start"
            sideOffset={6}
            collisionPadding={12}
            className="apex-panel-surface z-50 w-80 overflow-hidden rounded-2xl border-2 p-0 shadow-2xl animate-in fade-in zoom-in-95"
          >
            <div className="h-1 bg-linear-to-r from-[oklch(0.78_0.08_85)] via-[oklch(0.65_0.1_195)] to-[oklch(0.62_0.1_300)]" />
            <div className="space-y-3 p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="truncate text-sm font-semibold">{g.name}</p>
                <StatusBadge status={g.standing} />
              </div>
              <ul className="space-y-2">
                {g.branches.slice(0, 5).map((b) => (
                  <li
                    key={b.id}
                    className="flex items-center justify-between gap-2 text-sm"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium">
                        {b.name}
                      </span>
                      <span className="block truncate font-mono text-[11px] text-muted-foreground">
                        {b.tin}
                      </span>
                    </span>
                    <StatusBadge status={b.status} />
                  </li>
                ))}
                {n > 5 ? (
                  <li className="text-[11px] text-muted-foreground">
                    +{n - 5} more
                  </li>
                ) : null}
              </ul>
              <Button
                size="sm"
                variant="outline"
                className="w-full"
                onClick={() => setSheet(true)}
              >
                Open detail
              </Button>
            </div>
          </HoverCard.Content>
        </HoverCard.Portal>
      </HoverCard.Root>

      <Sheet open={sheet} onOpenChange={setSheet}>
        <SheetContent className="apex-sheet-scroll w-full overflow-y-auto p-0 data-[side=right]:sm:max-w-lg">
          <div className="h-1 bg-linear-to-r from-[oklch(0.78_0.08_85)] via-[oklch(0.65_0.1_195)] to-[oklch(0.62_0.1_300)]" />
          <SheetHeader className="space-y-1 border-b border-white/8 px-6 pb-5 pt-5">
            <SheetTitle className="text-xl leading-tight">{g.name}</SheetTitle>
            <SheetDescription>
              {n} branch{n === 1 ? "" : "es"} · each branch has its own TIN,
              billing and staff.
            </SheetDescription>
          </SheetHeader>
          <div className="space-y-5 px-6 py-5">
            <div className="grid grid-cols-3 gap-3">
              <BranchTile label="Branches" value={n} />
              <BranchTile label="Active" value={active} />
              <BranchTile
                label="Restricted"
                value={
                  g.branches.filter(
                    (b) => b.status === "suspended" || b.status === "locked",
                  ).length
                }
              />
            </div>
            <ul className="space-y-3">
              {g.branches.map((b, i) => (
                <li
                  key={b.id}
                  className="rounded-xl border border-white/10 bg-white/3 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 font-medium">
                        <span className="truncate">{b.name}</span>
                        {i === 0 ? (
                          <Badge variant="secondary" className="text-[10px]">
                            Main
                          </Badge>
                        ) : null}
                      </p>
                      <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                        TIN {b.tin}
                      </p>
                    </div>
                    <StatusBadge status={b.status} />
                  </div>
                  <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <MapPin className="size-3.5" />{" "}
                    {[b.city, b.address].filter(Boolean).join(", ") ||
                      "No address"}
                  </p>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <p className="text-muted-foreground">Members</p>
                      <p className="font-medium tabular-nums">
                        up to {b.member_limit}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Yearly fee</p>
                      <p className="font-medium tabular-nums">
                        {etb(b.yearly_fee)}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Modules</p>
                      <p className="font-medium tabular-nums">
                        {b.modules.length}
                      </p>
                    </div>
                  </div>
                  <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="mt-3 w-full"
                  >
                    <Link href={`/tenants/${b.tin}`}>Open branch</Link>
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

function TenantsContent() {
  const { can } = useAuth();
  const sheet = useCreateTenantSheet();
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawStatus = searchParams.get("status") || "all";
  const status = STATUS_OPTIONS.some((t) => t.value === rawStatus)
    ? rawStatus
    : "all";
  const [sub, setSub] = useState<"all" | "suspended" | "locked">("all");
  const inactive = status === "inactive";

  // Every branch, so each tenant can show all of its branches whatever the status filter is.
  const { data, error, loading } = useLoad(
    () => apiAll<Tenant>("/apex/tenants/"),
    [],
  );
  const agents = useLoad(
    () =>
      can("agents")
        ? apiAll<Agent>("/apex/agents/")
        : Promise.resolve([] as Agent[]),
    [can],
  );
  const all = useMemo(() => data ?? [], [data]);
  const inactiveCounts = useMemo(
    () => ({
      all: all.filter((t) => t.status === "suspended" || t.status === "locked")
        .length,
      suspended: all.filter((t) => t.status === "suspended").length,
      locked: all.filter((t) => t.status === "locked").length,
    }),
    [all],
  );

  // One row per tenant (owner group) with its branches.
  const tenants = useMemo<TenantGroup[]>(() => {
    const map = new Map<string, Tenant[]>();
    for (const t of all) {
      const key = t.owner_group != null ? `g${t.owner_group}` : `t${t.id}`;
      map.set(key, [...(map.get(key) ?? []), t]);
    }
    const matches = (t: Tenant) => {
      if (inactive)
        return sub === "all"
          ? t.status === "suspended" || t.status === "locked"
          : t.status === sub;
      return status === "all" || t.status === status;
    };
    const groups: TenantGroup[] = [];
    for (const [key, branches] of map) {
      if (!branches.some(matches)) continue;
      const sorted = [...branches].sort((x, y) =>
        x.created_at.localeCompare(y.created_at),
      );
      const main = sorted[0];
      groups.push({
        key,
        name: main.owner_group_name ?? main.name,
        main,
        branches: sorted,
        standing:
          STANDING_RANK.find((st) => sorted.some((b) => b.status === st)) ??
          main.status,
        created: main.created_at,
      });
    }
    return groups.sort((x, y) => x.name.localeCompare(y.name));
  }, [all, status, inactive, sub]);

  const columns = useMemo<ColumnDef<TenantGroup>[]>(
    () => [
      {
        id: "gym",
        header: "Gym",
        meta: { label: "Gym", className: "align-middle" },
        accessorFn: (g) =>
          `${g.name} ${g.branches.map((b) => b.tin).join(" ")}`,
        cell: ({ row }) => (
          <Link
            href={`/tenants/${row.original.main.tin}`}
            className="group/gym flex min-w-0 items-center gap-3"
          >
            <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-white/5 text-xs font-semibold uppercase text-muted-foreground transition-colors group-hover/gym:border-primary/40">
              {row.original.main.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={row.original.main.logo_url}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                row.original.name.slice(0, 2)
              )}
            </span>
            <span className="min-w-0">
              <span className="block max-w-56 truncate font-medium text-foreground transition-colors group-hover/gym:text-[oklch(0.82_0.04_85)]">
                {row.original.name}
              </span>
              <span className="block font-mono text-[11px] tracking-wide text-muted-foreground">
                {row.original.main.tin}
              </span>
            </span>
          </Link>
        ),
      },
      {
        id: "branches",
        header: "Branches",
        meta: { label: "Branches", className: "align-middle" },
        accessorFn: (g) =>
          `${g.branches.length} ${g.branches.map((b) => `${b.name} ${b.city ?? ""}`).join(" ")}`,
        cell: ({ row }) => <BranchesCell g={row.original} />,
      },
      {
        id: "agent",
        header: "Sales agent",
        meta: { label: "Sales agent", className: "align-middle" },
        accessorFn: (g) =>
          (agents.data ?? []).find((a) => a.id === g.main.sales_agent)?.name ??
          "",
        cell: ({ row }) => (
          <span className="block max-w-36 truncate text-sm text-muted-foreground">
            {(agents.data ?? []).find(
              (a) => a.id === row.original.main.sales_agent,
            )?.name || "—"}
          </span>
        ),
      },
      {
        id: "status",
        header: "Status",
        meta: { label: "Status", className: "align-middle" },
        accessorFn: (g) => g.standing,
        cell: ({ row }) => <StatusBadge status={row.original.standing} />,
      },
      {
        id: "created",
        header: "Created",
        meta: { label: "Created", className: "align-middle whitespace-nowrap" },
        accessorFn: (g) => g.created,
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">
            {fmtDate(row.original.created)}
          </span>
        ),
      },
    ],
    [agents.data],
  );

  return (
    <div className="space-y-6">
      <ApexPageHeader
        title={inactive ? "Inactive Tenants" : "All tenants"}
        description={
          inactive
            ? "Suspended and locked gyms. Their staff cannot sign in until the gym is restored from Access control on the tenant page."
            : "Click a gym to open its detail page. One branch is one tenant with one TIN."
        }
        breadcrumbs={
          inactive
            ? [
                { label: "Tenants", href: "/tenants" },
                { label: "Inactive Tenants" },
              ]
            : undefined
        }
        actions={
          !inactive && can("tenants", "create") ? (
            <Button size="sm" variant="apex" onClick={sheet.open}>
              <Plus className="mr-2 h-4 w-4" />
              Create tenant
            </Button>
          ) : undefined
        }
      />

      {error ? <ApexErrorAlert message={error} /> : null}

      {inactive ? (
        <div className="space-y-5">
          <Tabs
            value={sub}
            onValueChange={(v) => setSub(v as typeof sub)}
            className="w-full"
          >
            <TabsList className="h-auto w-full flex-wrap justify-start gap-2.5 rounded-none border-0 bg-transparent p-0 shadow-none">
              {(
                [
                  { value: "all", label: "All" },
                  { value: "suspended", label: "Suspended" },
                  { value: "locked", label: "Locked" },
                ] as const
              ).map((tab) => (
                <TabsTrigger
                  key={tab.value}
                  value={tab.value}
                  className="apex-tabs-trigger h-11 flex-none gap-2 rounded-xl border border-white/8 bg-white/3 px-3.5 py-2 text-left leading-none shadow-sm transition-all duration-150 hover:border-white/12 hover:bg-white/4.5 data-[state=active]:border-[oklch(0.68_0.05_85/0.28)] data-[state=active]:bg-[oklch(0.24_0.014_265)] data-[state=active]:text-foreground data-[state=active]:shadow-[0_8px_20px_-12px_oklch(0.88_0.06_85/0.45)]"
                >
                  <span className="text-sm font-medium tracking-tight">
                    {tab.label}
                  </span>
                  <span className="rounded-full bg-black/10 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-muted-foreground dark:bg-white/10">
                    {inactiveCounts[tab.value]}
                  </span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <div className="flex flex-col gap-4 rounded-2xl border border-white/8 bg-linear-to-r from-background/95 via-background/82 to-background/95 px-4 py-4 shadow-sm sm:px-5">
            <div className="flex items-start gap-3">
              <div className="rounded-2xl border border-[oklch(0.68_0.05_85/0.16)] bg-[oklch(0.68_0.05_85/0.08)] p-2.5">
                <ShieldOff className="h-4.5 w-4.5 text-[oklch(0.82_0.05_85)]" />
              </div>
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold tracking-tight text-foreground">
                    Inactive snapshot
                  </p>
                  <Badge variant="secondary">
                    {sub === "all"
                      ? "All inactive"
                      : sub.charAt(0).toUpperCase() + sub.slice(1)}
                  </Badge>
                </div>
                <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
                  These gyms cannot use the gym software until they are restored
                  from Access control on the tenant detail page.
                </p>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-amber-500/14 bg-amber-500/6 px-3.5 py-3">
                <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-amber-100/80">
                  Suspended
                </p>
                <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">
                  {inactiveCounts.suspended}
                </p>
              </div>
              <div className="rounded-xl border border-rose-500/14 bg-rose-500/6 px-3.5 py-3">
                <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-rose-200/80">
                  Locked
                </p>
                <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">
                  {inactiveCounts.locked}
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {!inactive && !loading && all.length > 0 ? (
        <ApexTenantListSummary tenants={all} total={all.length} />
      ) : null}

      <ApexPanel contentClassName="p-4 sm:p-6">
        {loading && !data ? (
          <ApexTableSkeleton cols={6} />
        ) : (inactive ? inactiveCounts.all === 0 : all.length === 0 && status === "all") ? (
          <ApexEmptyState
            icon={inactive ? ShieldOff : Building2}
            title={inactive ? "No inactive tenants" : "No tenants found"}
            description={
              inactive
                ? "No suspended or locked gyms right now."
                : "Create the first gym to see it here."
            }
          />
        ) : (
          <>
            {!inactive ? (
              <div className="mb-3 flex justify-end">
                <ApexFilterCombobox
                  label="Status"
                  value={status}
                  options={FILTER_OPTIONS}
                  placeholder="Filter status…"
                  onChange={(v) =>
                    router.push(
                      v === "all" ? "/tenants" : `/tenants?status=${v}`,
                    )
                  }
                />
              </div>
            ) : null}
            <ApexDataTable
              data={tenants}
              columns={columns}
              noun="tenants"
              pageSize={10}
              showToolbar
              searchPlaceholder="Search gym, branch, TIN, city…"
              emptyState={null}
            />
          </>
        )}
      </ApexPanel>
    </div>
  );
}
