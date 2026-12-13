"use client";

import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { ChevronRight, PencilLine, Plus, Tags, Trash2 } from "lucide-react";
import { HoverCard } from "radix-ui";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { ApiError, api, apiAll, errorText } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { etb } from "@/lib/format";
import { MODULES, type PricingRule } from "@/lib/types";
import { useLoad } from "@/lib/use-load";
import { cn } from "@/lib/utils";
import { ApexDataTable } from "@/components/apex/layout/ApexDataTable";
import { ApexPageHeader } from "@/components/apex/layout/ApexPageHeader";
import { ApexPanel } from "@/components/apex/layout/ApexPanel";
import { ApexErrorAlert } from "@/components/apex/layout/ApexErrorAlert";
import { ApexEmptyState } from "@/components/apex/layout/ApexEmptyState";
import { ApexTableSkeleton } from "@/components/apex/layout/ApexTableSkeleton";
import { Field } from "@/components/console/common";

type Editor = { id?: number; modules: string[]; max_members: string; setup_fee: string; yearly_fee: string; description: string; is_active: boolean };

const BLANK: Editor = { modules: ["memberships"], max_members: "200", setup_fee: "", yearly_fee: "", description: "", is_active: true };
const modLabel = (k: string) => MODULES.find((m) => m.key === k)?.label ?? k;

function ActivePill({ active }: { active: boolean }) {
  return active ? (
    <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-200">
      <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_0_3px_rgba(74,222,128,0.14)]" />
      Active
    </span>
  ) : (
    <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-semibold text-muted-foreground">
      <span className="h-2 w-2 rounded-full bg-muted-foreground/70" />
      Inactive
    </span>
  );
}


function RuleFacts({ r }: { r: PricingRule }) {
  return (
    <dl className="grid grid-cols-3 gap-3 text-xs">
      <div>
        <dt className="text-muted-foreground">Max members</dt>
        <dd className="mt-0.5 font-semibold tabular-nums">Up to {r.max_members}</dd>
      </div>
      <div>
        <dt className="text-muted-foreground">Setup</dt>
        <dd className="mt-0.5 font-semibold tabular-nums">{etb(r.setup_fee)}</dd>
      </div>
      <div>
        <dt className="text-muted-foreground">Yearly</dt>
        <dd className="mt-0.5 font-semibold tabular-nums">{etb(r.yearly_fee)}</dd>
      </div>
    </dl>
  );
}

/** Modules cell: the count (or the single module), a hover preview, and a click-through detail sheet. */
function ModulesDetail({ rule, canEdit, onEdit, onDelete }: { rule: PricingRule; canEdit: boolean; onEdit: () => void; onDelete: () => void }) {
  const [sheet, setSheet] = useState(false);
  const count = rule.modules.length;
  const label = count === 1 ? modLabel(rule.modules[0]) : `${count} modules`;
  return (
    <>
      <HoverCard.Root openDelay={220} closeDelay={120}>
        <HoverCard.Trigger asChild>
          <button
            type="button"
            onClick={() => setSheet(true)}
            aria-label={`Details for ${label}`}
            className="group/detail -mx-3 -my-3.5 flex w-[calc(100%+1.5rem)] cursor-pointer items-center gap-1.5 px-3 py-3.5 text-left outline-none transition-colors hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            <Badge variant="outline" className="border-white/10 bg-white/5 font-medium">
              {label}
            </Badge>
            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 transition-opacity group-hover/detail:opacity-70" />
          </button>
        </HoverCard.Trigger>
        <HoverCard.Portal>
          <HoverCard.Content side="bottom" align="start" sideOffset={6} collisionPadding={12} className="apex-panel-surface z-50 w-80 space-y-3 rounded-xl border-2 p-4 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-semibold">{count} module{count === 1 ? "" : "s"}</p>
              <ActivePill active={rule.is_active} />
            </div>
            <RuleFacts r={rule} />
            <div className="flex flex-wrap gap-1.5 border-t border-white/8 pt-3">
              {rule.modules.map((m) => (
                <Badge key={m} variant="outline" className="border-white/10 bg-white/5 text-[11px]">
                  {modLabel(m)}
                </Badge>
              ))}
            </div>
            <Button size="sm" variant="outline" className="w-full" onClick={() => setSheet(true)}>
              Open detail
            </Button>
          </HoverCard.Content>
        </HoverCard.Portal>
      </HoverCard.Root>

      <Sheet open={sheet} onOpenChange={setSheet}>
        <SheetContent className="apex-sheet-scroll w-full overflow-y-auto data-[side=right]:sm:max-w-lg">
          <SheetHeader className="space-y-1 border-b border-white/8 pb-4">
            <SheetTitle>{count} module{count === 1 ? "" : "s"} pricing rule</SheetTitle>
            <SheetDescription>Up to {rule.max_members} members{rule.description ? ` · ${rule.description}` : ""}</SheetDescription>
          </SheetHeader>
          <div className="space-y-5 px-4 pb-4">
            <div className="flex items-center justify-between">
              <ActivePill active={rule.is_active} />
            </div>
            <RuleFacts r={rule} />
            <div className="space-y-2">
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Included modules</p>
              <ul className="space-y-2">
                {rule.modules.map((m) => (
                  <li key={m} className="rounded-xl border border-white/10 bg-white/3 p-3">
                    <p className="text-sm font-medium">{modLabel(m)}</p>
                    <p className="text-xs text-muted-foreground">{MODULES.find((x) => x.key === m)?.description}</p>
                  </li>
                ))}
              </ul>
            </div>
            {canEdit ? (
              <div className="flex gap-2 border-t border-white/8 pt-4">
                <Button
                  variant="apex"
                  size="sm"
                  onClick={() => {
                    setSheet(false);
                    onEdit();
                  }}
                >
                  <PencilLine className="mr-1.5 h-3.5 w-3.5" /> Edit rule
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    setSheet(false);
                    onDelete();
                  }}
                >
                  <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Delete
                </Button>
              </div>
            ) : null}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

function RuleSheet({ initial, onClose, onSaved }: { initial: Editor; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState<Editor>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof Editor>(k: K, v: Editor[K]) => setF((p) => ({ ...p, [k]: v }));

  async function save() {
    const e: Record<string, string> = {};
    if (!(Number(f.max_members) >= 1)) e.max_members = "Enter a member cap of at least 1.";
    if (f.setup_fee === "" || Number(f.setup_fee) < 0) e.setup_fee = "Enter a fee of 0 or more.";
    if (f.yearly_fee === "" || Number(f.yearly_fee) < 0) e.yearly_fee = "Enter a fee of 0 or more.";
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      const body = {
        modules: f.modules,
        max_members: Number(f.max_members),
        setup_fee: Number(f.setup_fee).toFixed(2),
        yearly_fee: Number(f.yearly_fee).toFixed(2),
        description: f.description.trim(),
        is_active: f.is_active,
      };
      await api(f.id ? `/apex/pricing-rules/${f.id}/` : "/apex/pricing-rules/", { method: f.id ? "PATCH" : "POST", body });
      toast.success(f.id ? "Pricing rule updated." : "Pricing rule created.");
      onSaved();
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
      <DialogContent className="apex-panel-surface max-h-[90vh] gap-0 overflow-y-auto p-0 sm:max-w-3xl">
        <div className="h-1 bg-linear-to-r from-primary via-[oklch(0.72_0.08_85)] to-[oklch(0.68_0.12_300)]" />
        <DialogHeader className="border-b border-white/6 px-6 py-5">
          <div className="flex items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[oklch(0.32_0.06_85)] text-[oklch(0.92_0.04_85)] ring-1 ring-[oklch(0.72_0.08_85/0.4)]">
              <Tags className="size-5" />
            </span>
            <div className="space-y-1">
              <DialogTitle className="text-xl">{f.id ? "Edit pricing rule" : "New pricing rule"}</DialogTitle>
              <DialogDescription>
                A gym with exactly these modules and up to this many members is priced by this rule. The smallest cap that covers the gym wins.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <div className="space-y-6 px-6 py-5">
          <div className="space-y-3">
            <p className="text-sm font-semibold">Modules</p>
            {errors.modules ? <p className="text-xs text-destructive">{errors.modules}</p> : null}
            <div className="grid gap-3 sm:grid-cols-2">
              {MODULES.map((m) => {
                const checked = f.modules.includes(m.key);
                return (
                  <label key={m.key} className={cn("flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-white/3 p-3.5 transition-colors hover:border-white/20", checked && "border-primary/50 bg-primary/8")}>
                    <Checkbox
                      checked={checked}
                      disabled={m.required}
                      onCheckedChange={(c) => set("modules", c ? [...f.modules, m.key] : f.modules.filter((k) => k !== m.key))}
                      className="mt-0.5"
                    />
                    <span>
                      <span className="block text-sm font-medium">
                        {m.label}
                        {m.required ? <span className="ml-2 text-xs text-primary">Required</span> : null}
                      </span>
                      <span className="block text-xs text-muted-foreground">{m.description}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
          <div className="space-y-4 rounded-xl border border-white/10 bg-white/3 p-4">
            <p className="text-sm font-semibold">Cap and fees</p>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Max members" error={errors.max_members}>
                <Input className="h-11" type="number" min={1} value={f.max_members} onChange={(e) => set("max_members", e.target.value)} />
              </Field>
              <Field label="Setup fee (ETB)" error={errors.setup_fee}>
                <Input className="h-11" type="number" min={0} step="0.01" value={f.setup_fee} onChange={(e) => set("setup_fee", e.target.value)} />
              </Field>
              <Field label="Yearly fee (ETB)" error={errors.yearly_fee}>
                <Input className="h-11" type="number" min={0} step="0.01" value={f.yearly_fee} onChange={(e) => set("yearly_fee", e.target.value)} />
              </Field>
            </div>
            <Field label="Description" error={errors.description} hint="Optional note shown in the catalog.">
              <Input className="h-11" value={f.description} maxLength={240} onChange={(e) => set("description", e.target.value)} />
            </Field>
          </div>
          <label className="flex items-center justify-between rounded-xl border border-white/10 bg-white/3 p-4">
            <span>
              <span className="block text-sm font-medium">Active</span>
              <span className="block text-xs text-muted-foreground">Only active rules price new gyms.</span>
            </span>
            <Switch checked={f.is_active} onCheckedChange={(v) => set("is_active", v)} />
          </label>
          {errors.non_field_errors ? <p className="text-sm text-destructive">{errors.non_field_errors}</p> : null}
        </div>
        <DialogFooter className="border-t border-white/6 px-6 py-4">
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant="apex" onClick={save} disabled={busy}>
            {busy ? "Saving..." : "Save rule"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function PricingPage() {
  const { can } = useAuth();
  const canEdit = can("platform", "edit");
  const { data, error, loading, reload } = useLoad(() => (can("platform") ? apiAll<PricingRule>("/apex/pricing-rules/") : Promise.resolve([] as PricingRule[])), [can]);
  const [editing, setEditing] = useState<Editor | null>(null);
  const [deleting, setDeleting] = useState<PricingRule | null>(null);
  const rules = data ?? [];

  const columns = useMemo<ColumnDef<PricingRule>[]>(
    () => [
      {
        id: "modules",
        header: "Modules",
        meta: { label: "Modules" },
        accessorFn: (r) => r.modules.map(modLabel).join(" "),
        cell: ({ row }) => (
          <ModulesDetail
            rule={row.original}
            canEdit={canEdit}
            onEdit={() =>
              setEditing({
                id: row.original.id,
                modules: row.original.modules,
                max_members: String(row.original.max_members),
                setup_fee: row.original.setup_fee,
                yearly_fee: row.original.yearly_fee,
                description: row.original.description,
                is_active: row.original.is_active,
              })
            }
            onDelete={() => setDeleting(row.original)}
          />
        ),
      },
      { id: "cap", header: "Max members", meta: { label: "Max members" }, accessorFn: (r) => r.max_members, cell: ({ row }) => <span className="tabular-nums">Up to {row.original.max_members}</span> },
      { id: "setup", header: "Setup fee", meta: { label: "Setup fee" }, accessorFn: (r) => r.setup_fee, cell: ({ row }) => <span className="tabular-nums">{etb(row.original.setup_fee)}</span> },
      { id: "yearly", header: "Yearly fee", meta: { label: "Yearly fee" }, accessorFn: (r) => r.yearly_fee, cell: ({ row }) => <span className="tabular-nums">{etb(row.original.yearly_fee)}</span> },
      { id: "status", header: "Status", meta: { label: "Status" }, accessorFn: (r) => (r.is_active ? "active" : "inactive"), cell: ({ row }) => <ActivePill active={row.original.is_active} /> },
      { accessorKey: "description", header: "Note", meta: { label: "Note" }, cell: ({ row }) => <span className="text-muted-foreground">{row.original.description || "—"}</span> },
      {
        id: "actions",
        header: "",
        enableHiding: false,
        cell: ({ row }) =>
          canEdit ? (
            <div className="flex justify-end gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setEditing({
                    id: row.original.id,
                    modules: row.original.modules,
                    max_members: String(row.original.max_members),
                    setup_fee: row.original.setup_fee,
                    yearly_fee: row.original.yearly_fee,
                    description: row.original.description,
                    is_active: row.original.is_active,
                  })
                }
              >
                <PencilLine className="mr-1.5 h-3.5 w-3.5" />
                Edit
              </Button>
              <Button size="sm" variant="destructive" onClick={() => setDeleting(row.original)}>
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          ) : null,
      },
    ],
    [canEdit],
  );

  return (
    <div className="space-y-6">
      <ApexPageHeader
        title="Pricing catalog"
        description="Setup and yearly fees by module set and member cap. New gyms are priced from this catalog."
        actions={
          canEdit ? (
            <Button size="sm" variant="apex" onClick={() => setEditing({ ...BLANK })}>
              <Plus className="mr-2 h-4 w-4" />
              New pricing rule
            </Button>
          ) : undefined
        }
      />
      {error ? <ApexErrorAlert message={error} /> : null}
      <ApexPanel contentClassName="p-4 sm:p-6">
        {loading && !data ? (
          <ApexTableSkeleton cols={5} />
        ) : !can("platform") ? (
          <ApexEmptyState icon={Tags} title="Platform admins only" description="The pricing catalog is managed by platform admins." />
        ) : rules.length === 0 ? (
          <ApexEmptyState
            icon={Tags}
            title="No pricing rules yet"
            description="Add a rule for each module set and member cap you sell. Gyms cannot be created without a matching rule."
            action={
              canEdit ? (
                <Button size="sm" variant="apex" onClick={() => setEditing({ ...BLANK })}>
                  <Plus className="mr-2 h-4 w-4" />
                  New pricing rule
                </Button>
              ) : undefined
            }
          />
        ) : (
          <ApexDataTable data={rules} columns={columns} noun="rules" pageSize={10} showToolbar searchPlaceholder="Search modules, note…" />
        )}
      </ApexPanel>

      {editing ? <RuleSheet key={editing.id ?? "new"} initial={editing} onClose={() => setEditing(null)} onSaved={reload} /> : null}

      <AlertDialog open={Boolean(deleting)} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this pricing rule?</AlertDialogTitle>
            <AlertDialogDescription>
              Existing gyms keep their fees. New gyms with these modules and up to {deleting?.max_members} members can no longer be created until another rule covers them.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={async () => {
                if (!deleting) return;
                try {
                  await api(`/apex/pricing-rules/${deleting.id}/`, { method: "DELETE" });
                  toast.success("Pricing rule deleted.");
                  reload();
                } catch (e) {
                  toast.error(errorText(e));
                }
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
