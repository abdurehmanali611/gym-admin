"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { UserPlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ApexDataTable } from "@/components/apex/layout/ApexDataTable";
import { ApexErrorAlert } from "@/components/apex/layout/ApexErrorAlert";
import { ApexTableSkeleton } from "@/components/apex/layout/ApexTableSkeleton";

import { useMemo, useState } from "react";
import { Check, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ApiError, api, apiAll, errorText } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { fmtDate } from "@/lib/format";
import { MODULES, type BranchRequest } from "@/lib/types";
import { useLoad } from "@/lib/use-load";
import {
  Field,
  PageHeader,
  ReasonDialog,
  StatusBadge,
} from "@/components/console/common";

type Filter = "pending" | "approved" | "rejected";

function ApproveDialog({ req, onClose, onDone }: { req: BranchRequest; onClose: () => void; onDone: () => void }) {
  const [tin, setTin] = useState(req.tin ?? "");
  const [setup, setSetup] = useState("");
  const [yearly, setYearly] = useState("");
  const [members, setMembers] = useState("");
  const [staff, setStaff] = useState("");
  const [modules, setModules] = useState<string[]>(["memberships"]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function submit() {
    const e: Record<string, string> = {};
    if (!/^\d{10}$/.test(tin)) e.tin = "TIN must be exactly 10 digits.";
    if (setup === "" || Number(setup) < 0) e.setup_fee = "Enter the setup fee (0 if none).";
    if (yearly === "" || Number(yearly) < 0) e.yearly_fee = "Enter the yearly fee (0 if none).";
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      const body: Record<string, unknown> = {
        tin,
        setup_fee: Number(setup).toFixed(2),
        yearly_fee: Number(yearly).toFixed(2),
        modules,
      };
      if (members) body.member_limit = Number(members);
      if (staff) body.staff_limit = Number(staff);
      await api(`/branch-requests/${req.id}/approve/`, { method: "POST", body });
      toast.success(`${req.name} approved and created as a tenant.`);
      onDone();
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.errors) {
        const m: Record<string, string> = {};
        for (const [k, v] of Object.entries(err.errors)) m[k] = Array.isArray(v) ? v.join(" ") : String(v);
        setErrors(m);
      } else toast.error(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="max-h-[90svh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Approve {req.name}</DialogTitle>
          <DialogDescription>
            Approving creates a new branch tenant for {req.owner_group_name}. Set its TIN and fees.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="TIN" error={errors.tin} hint="Exactly 10 digits, unique per branch.">
              <Input inputMode="numeric" maxLength={10} value={tin} onChange={(e) => setTin(e.target.value.replace(/\D/g, ""))} />
            </Field>
          </div>
          <Field label="Setup fee (ETB)" error={errors.setup_fee}>
            <Input type="number" min={0} step="0.01" value={setup} onChange={(e) => setSetup(e.target.value)} />
          </Field>
          <Field label="Yearly fee (ETB)" error={errors.yearly_fee}>
            <Input type="number" min={0} step="0.01" value={yearly} onChange={(e) => setYearly(e.target.value)} />
          </Field>
          <Field label="Member limit" error={errors.member_limit} hint="Leave blank for 500.">
            <Input type="number" min={1} value={members} onChange={(e) => setMembers(e.target.value)} />
          </Field>
          <Field label="Staff limit" error={errors.staff_limit} hint="Leave blank for 10.">
            <Input type="number" min={1} value={staff} onChange={(e) => setStaff(e.target.value)} />
          </Field>
          <div className="sm:col-span-2">
            <p className="mb-1.5 text-sm font-medium">Modules</p>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {MODULES.map((m) => (
                <label key={m.key} className="flex items-center gap-2 text-sm" title={m.description}>
                  <Checkbox
                    checked={modules.includes(m.key)}
                    disabled={m.required}
                    onCheckedChange={(c) => setModules(c ? [...modules, m.key] : modules.filter((k) => k !== m.key))}
                  />
                  {m.label}
                </label>
              ))}
            </div>
          </div>
          {errors.detail ? <p className="text-sm text-destructive sm:col-span-2">{errors.detail}</p> : null}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={busy}>
            {busy ? "Approving..." : "Approve branch"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function BranchRequestsPanel({ hideWhenEmpty = false }: { hideWhenEmpty?: boolean }) {
  const { can } = useAuth();
  const [filter, setFilter] = useState<Filter | "all">("all");
  const [approving, setApproving] = useState<BranchRequest | null>(null);
  const [rejecting, setRejecting] = useState<BranchRequest | null>(null);
  const { data, error, loading, reload } = useLoad(() => apiAll<BranchRequest>("/branch-requests/"), []);
  const canDecide = can("branches", "approve");
  const all = useMemo(() => data ?? [], [data]);
  const counts = useMemo(
    () => ({
      all: all.length,
      pending: all.filter((r) => r.status === "pending").length,
      approved: all.filter((r) => r.status === "approved").length,
      rejected: all.filter((r) => r.status === "rejected").length,
    }),
    [all],
  );
  const rows = useMemo(() => (filter === "all" ? all : all.filter((r) => r.status === filter)), [all, filter]);

  const columns = useMemo<ColumnDef<BranchRequest>[]>(
    () => [
      {
        id: "branch",
        header: "Branch",
        meta: { label: "Branch" },
        accessorFn: (r) => `${r.name} ${r.tin}`,
        cell: ({ row }) => (
          <div>
            <p className="font-medium">{row.original.name}</p>
            <p className="font-mono text-xs text-muted-foreground">{row.original.tin || "TIN set on approval"}</p>
          </div>
        ),
      },
      { id: "owner", header: "Owner group", meta: { label: "Owner group" }, accessorFn: (r) => r.owner_group_name, cell: ({ row }) => <span className="text-sm">{row.original.owner_group_name}</span> },
      {
        id: "location",
        header: "Location",
        meta: { label: "Location" },
        accessorFn: (r) => [r.city, r.address].filter(Boolean).join(", "),
        cell: ({ row }) => <span className="text-sm text-muted-foreground">{[row.original.city, row.original.address].filter(Boolean).join(", ") || "—"}</span>,
      },
      { id: "phone", header: "Phone", meta: { label: "Phone" }, accessorFn: (r) => r.phone, cell: ({ row }) => <span className="text-sm">{row.original.phone || "—"}</span> },
      {
        id: "status",
        header: "Status",
        meta: { label: "Status", className: "whitespace-nowrap", headerClassName: "whitespace-nowrap" },
        accessorFn: (r) => r.status,
        cell: ({ row }) => (
          <div>
            <StatusBadge status={row.original.status} />
            {row.original.decision_note ? <p className="mt-1 max-w-48 truncate text-xs text-muted-foreground">{row.original.decision_note}</p> : null}
          </div>
        ),
      },
      {
        id: "requested",
        header: "Requested",
        meta: { label: "Requested" },
        accessorFn: (r) => r.created_at,
        cell: ({ row }) => {
          const waitMins = Math.floor((Date.now() - new Date(row.original.created_at).getTime()) / 60000);
          return (
            <div className="text-sm text-muted-foreground">
              {fmtDate(row.original.created_at)}
              {row.original.status === "pending" ? (
                <Badge variant={waitMins > 60 * 24 ? "warning" : "secondary"} className="mt-1.5 block w-fit text-[10px]">
                  Waiting {waitMins >= 1440 ? `${Math.floor(waitMins / 1440)} d` : waitMins >= 60 ? `${Math.floor(waitMins / 60)} h` : `${waitMins} min`}
                </Badge>
              ) : null}
            </div>
          );
        },
      },
      {
        id: "action",
        header: () => <div className="text-right">Action</div>,
        enableHiding: false,
        enableSorting: false,
        meta: { className: "whitespace-nowrap", headerClassName: "whitespace-nowrap" },
        cell: ({ row }) =>
          row.original.status === "pending" && canDecide ? (
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="success" className="apex-row-action" onClick={() => setApproving(row.original)}>
                <Check className="size-3.5" /> Approve
              </Button>
              <Button size="sm" variant="outline" className="apex-row-action border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => setRejecting(row.original)}>
                <X className="size-3.5" /> Reject
              </Button>
            </div>
          ) : (
            <div className="text-right text-xs text-muted-foreground">—</div>
          ),
      },
    ],
    [canDecide],
  );

  // Another list on the page already has content: don't stack an empty one next to it.
  if (hideWhenEmpty && !error && all.length === 0) return null;

  return (
    <div className="space-y-5">
      {error ? <ApexErrorAlert message={error} /> : null}
      <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter | "all")} className="w-full">
        <TabsList className="h-auto w-full flex-wrap justify-start gap-2.5 rounded-none border-0 bg-transparent p-0 shadow-none">
          {(
            [
              { value: "all", label: "All" },
              { value: "pending", label: "Pending" },
              { value: "approved", label: "Approved" },
              { value: "rejected", label: "Rejected" },
            ] as const
          ).map((tab) => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              className="apex-tabs-trigger h-11 flex-none gap-2 rounded-xl border border-white/8 bg-white/3 px-3.5 py-2 text-left leading-none shadow-sm transition-all duration-150 hover:border-white/12 hover:bg-white/4.5 data-[state=active]:border-[oklch(0.68_0.05_85/0.28)] data-[state=active]:bg-[oklch(0.24_0.014_265)] data-[state=active]:text-foreground data-[state=active]:shadow-[0_8px_20px_-12px_oklch(0.88_0.06_85/0.45)]"
            >
              <span className="text-sm font-medium tracking-tight">{tab.label}</span>
              <span className="rounded-full bg-black/10 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-muted-foreground dark:bg-white/10">{counts[tab.value]}</span>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="flex flex-col gap-4 rounded-2xl border border-white/8 bg-linear-to-r from-background/95 via-background/82 to-background/95 px-4 py-4 shadow-sm sm:px-5">
        <div className="flex items-start gap-3">
          <div className="rounded-2xl border border-[oklch(0.68_0.05_85/0.16)] bg-[oklch(0.68_0.05_85/0.08)] p-2.5">
            <UserPlus className="h-4.5 w-4.5 text-[oklch(0.82_0.05_85)]" />
          </div>
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold tracking-tight text-foreground">Signup snapshot</p>
              <Badge variant="secondary">{new Date().toLocaleDateString(undefined, { month: "long", year: "numeric" })}</Badge>
              <Badge variant="outline">{filter === "all" ? "All statuses" : filter.charAt(0).toUpperCase() + filter.slice(1)}</Badge>
            </div>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">New branches owners asked for. Approving a request creates the tenant with its TIN, modules, member limit and fees.</p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-amber-500/14 bg-amber-500/6 px-3.5 py-3">
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-amber-100/80">Pending review</p>
            <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">{counts.pending}</p>
            <p className="mt-1 text-xs text-muted-foreground">Waiting for Apex action</p>
          </div>
          <div className="rounded-xl border border-emerald-500/14 bg-emerald-500/6 px-3.5 py-3">
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-emerald-200/80">Approved</p>
            <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">{counts.approved}</p>
            <p className="mt-1 text-xs text-muted-foreground">Became tenants</p>
          </div>
          <div className="rounded-xl border border-rose-500/14 bg-rose-500/6 px-3.5 py-3">
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-rose-200/80">Rejected</p>
            <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">{counts.rejected}</p>
            <p className="mt-1 text-xs text-muted-foreground">Owner was told why</p>
          </div>
        </div>
      </div>

      {loading && !data ? (
        <ApexTableSkeleton cols={7} />
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 bg-white/2 px-6 py-16 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/8 bg-white/4">
            <UserPlus className="h-5 w-5 text-muted-foreground" />
          </div>
          <p className="text-sm font-semibold text-foreground">No signups</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">{filter === "pending" ? "No pending branch requests right now." : "No branch requests match this filter."}</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-white/8 bg-background/40">
          <ApexDataTable data={rows} columns={columns} noun="signups" pageSize={10} tableClassName="min-w-max" showToolbar searchPlaceholder="Search branch, owner group, TIN…" rowClassName="hover:bg-white/3" />
        </div>
      )}

      {approving ? <ApproveDialog req={approving} onClose={() => setApproving(null)} onDone={reload} /> : null}
      {rejecting ? (
        <ReasonDialog
          open
          onOpenChange={(o) => !o && setRejecting(null)}
          title={`Reject ${rejecting.name}`}
          description="The owner will see this note."
          label="Note"
          confirmLabel="Reject request"
          destructive
          onConfirm={async (note) => {
            await api(`/branch-requests/${rejecting.id}/reject/`, { method: "POST", body: { note } });
            toast.success("Request rejected.");
            reload();
          }}
        />
      ) : null}
    </div>
  );
}

export default function BranchRequestsPage() {
  return (
    <>
      <PageHeader
        title="Branch requests"
        description="Owners ask for new branches here. Approving creates the tenant with its TIN and fees."
      />
      <BranchRequestsPanel />
    </>
  );
}
