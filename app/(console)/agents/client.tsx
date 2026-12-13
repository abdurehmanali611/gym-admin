"use client";

import { useMemo, useState, type ReactNode } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Building2, ChevronRight, HandCoins, Mail, MapPin, Pencil, Phone, Plus, Trash2, Trophy } from "lucide-react";
import { HoverCard } from "radix-ui";
import { toast } from "sonner";
import { isValidPhoneNumber } from "react-phone-number-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { PhoneInput } from "@/components/phone-input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { api, apiAll, errorText, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { fmtDate, fmtDateTime } from "@/lib/format";
import type { Agent } from "@/lib/types";
import { useLoad } from "@/lib/use-load";
import { ApexDataTable } from "@/components/apex/layout/ApexDataTable";
import { ApexPageHeader } from "@/components/apex/layout/ApexPageHeader";
import { ApexPanel } from "@/components/apex/layout/ApexPanel";
import { ApexErrorAlert } from "@/components/apex/layout/ApexErrorAlert";
import { ApexEmptyState } from "@/components/apex/layout/ApexEmptyState";
import { ApexTableSkeleton } from "@/components/apex/layout/ApexTableSkeleton";
import { Field, StatCard } from "@/components/console/common";


function StatusPill({ active }: { active: boolean }) {
  return active ? (
    <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-200">
      <span className="h-2 w-2 rounded-full bg-emerald-400" /> Active
    </span>
  ) : (
    <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-semibold text-muted-foreground">
      <span className="h-2 w-2 rounded-full bg-muted-foreground/70" /> Inactive
    </span>
  );
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

function Avatar({ name, size = "md" }: { name: string; size?: "md" | "lg" }) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-2xl bg-[oklch(0.28_0.05_300)] font-semibold text-[oklch(0.86_0.1_300)] ring-1 ring-[oklch(0.6_0.1_300/0.35)]",
        size === "lg" ? "size-14 text-lg" : "size-10 text-sm",
      )}
    >
      {initials(name) || "?"}
    </span>
  );
}

function ContactLine({ icon: Icon, children, muted }: { icon: typeof Phone; children: ReactNode; muted?: boolean }) {
  return (
    <li className={cn("flex items-center gap-2.5 text-sm", muted && "text-muted-foreground")}>
      <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-muted-foreground">
        <Icon className="size-3.5" />
      </span>
      <span className="min-w-0 truncate">{children}</span>
    </li>
  );
}

function Tile({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/3 px-3.5 py-3">
      <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums">{value}</p>
      {hint ? <p className="mt-0.5 text-[11px] text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

/** Agent cell: name, phone and email stacked; hover previews the agent, click opens the detail sheet. */
function AgentDetail({ agent, canEdit, onEdit, onDelete }: { agent: Agent; canEdit: boolean; onEdit: () => void; onDelete: () => void }) {
  const [sheet, setSheet] = useState(false);
  return (
    <>
      <HoverCard.Root openDelay={220} closeDelay={120}>
        <HoverCard.Trigger asChild>
          <button
            type="button"
            onClick={() => setSheet(true)}
            aria-label={`Details for ${agent.name}`}
            className="group/detail -mx-3 -my-3.5 flex w-[calc(100%+1.5rem)] cursor-pointer items-center justify-between gap-2 px-3 py-3.5 text-left outline-none transition-colors hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            <span className="flex min-w-0 items-center gap-3">
              <Avatar name={agent.name} />
              <span className="min-w-0">
                <span className="block font-medium">{agent.name}</span>
                <span className="block text-xs text-muted-foreground">{agent.phone || "No phone"}</span>
                <span className="block text-xs text-muted-foreground">{agent.email || "No email"}</span>
              </span>
            </span>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover/detail:opacity-70" />
          </button>
        </HoverCard.Trigger>
        <HoverCard.Portal>
          <HoverCard.Content side="bottom" align="start" sideOffset={6} collisionPadding={12} className="apex-panel-surface z-50 w-80 overflow-hidden rounded-2xl border-2 p-0 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="h-1 bg-linear-to-r from-[oklch(0.68_0.12_300)] via-[oklch(0.72_0.08_85)] to-primary" />
            <div className="space-y-4 p-4">
              <div className="flex items-start gap-3">
                <Avatar name={agent.name} size="lg" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <p className="truncate text-base font-semibold leading-tight">{agent.name}</p>
                  <StatusPill active={agent.is_active} />
                </div>
              </div>
              <ul className="space-y-2">
                <ContactLine icon={Phone} muted={!agent.phone}>
                  {agent.phone || "No phone"}
                </ContactLine>
                <ContactLine icon={Mail} muted={!agent.email}>
                  {agent.email || "No email"}
                </ContactLine>
                <ContactLine icon={MapPin} muted={!agent.city}>
                  {agent.city || "No coverage set"}
                </ContactLine>
              </ul>
              <div className="grid grid-cols-2 gap-3">
                <Tile label="Gyms brought in" value={agent.tenants} />
                <Tile label="Registered" value={<span className="text-sm">{agent.created_at ? fmtDate(agent.created_at) : "—"}</span>} />
              </div>
              <Button size="sm" variant="outline" className="w-full" onClick={() => setSheet(true)}>
                Open detail
              </Button>
            </div>
          </HoverCard.Content>
        </HoverCard.Portal>
      </HoverCard.Root>

      <Sheet open={sheet} onOpenChange={setSheet}>
        <SheetContent className="apex-sheet-scroll w-full overflow-y-auto p-0 data-[side=right]:sm:max-w-lg">
          <div className="h-1 bg-linear-to-r from-[oklch(0.68_0.12_300)] via-[oklch(0.72_0.08_85)] to-primary" />
          <SheetHeader className="space-y-0 border-b border-white/8 px-6 pb-5 pt-5">
            <div className="flex items-start gap-4">
              <Avatar name={agent.name} size="lg" />
              <div className="min-w-0 space-y-2">
                <SheetTitle className="text-xl leading-tight">{agent.name}</SheetTitle>
                <SheetDescription className="sr-only">Sales agent details, contact information and gyms brought in.</SheetDescription>
                <StatusPill active={agent.is_active} />
              </div>
            </div>
          </SheetHeader>
          <div className="space-y-6 px-6 py-5">
            <div className="grid grid-cols-2 gap-3">
              <Tile label="Gyms brought in" value={agent.tenants} hint="Credited to this agent" />
              <Tile label="Registered" value={<span className="text-base">{agent.created_at ? fmtDate(agent.created_at) : "—"}</span>} hint={agent.created_at ? fmtDateTime(agent.created_at) : undefined} />
            </div>
            <section className="space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Contact</p>
              <ul className="space-y-2.5 rounded-xl border border-white/10 bg-white/3 p-4">
                <ContactLine icon={Phone} muted={!agent.phone}>
                  {agent.phone || "No phone"}
                </ContactLine>
                <ContactLine icon={Mail} muted={!agent.email}>
                  {agent.email || "No email"}
                </ContactLine>
                <ContactLine icon={MapPin} muted={!agent.city}>
                  {agent.city || "No city or coverage set"}
                </ContactLine>
              </ul>
            </section>
            <section className="space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Notes</p>
              <p className="whitespace-pre-wrap rounded-xl border border-white/10 bg-white/3 p-4 text-sm leading-relaxed text-muted-foreground">{agent.notes || "No notes."}</p>
            </section>
            {canEdit ? (
              <div className="flex gap-2 border-t border-white/8 pt-5">
                <Button
                  variant="apex"
                  onClick={() => {
                    setSheet(false);
                    onEdit();
                  }}
                >
                  <Pencil className="mr-1.5 h-4 w-4" /> Edit agent
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => {
                    setSheet(false);
                    onDelete();
                  }}
                >
                  <Trash2 className="mr-1.5 h-4 w-4" /> Delete
                </Button>
              </div>
            ) : null}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

function AgentDialog({ agent, onClose, onSaved }: { agent: Agent | null; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({
    full_name: agent?.name ?? "",
    phone: agent?.phone ?? "",
    email: agent?.email ?? "",
    city: agent?.city ?? "",
    notes: agent?.notes ?? "",
    is_active: agent?.is_active ?? true,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  async function save() {
    const e: Record<string, string> = {};
    if (!form.full_name.trim()) e.full_name = "Enter the agent's full name.";
    if (!form.phone) e.phone = "Enter a phone number.";
    else if (!isValidPhoneNumber(form.phone)) e.phone = "Enter a valid phone number with its country code.";
    if (form.email.trim() && !/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = "Enter a valid email address.";
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      const body = {
        full_name: form.full_name.trim(),
        phone: form.phone,
        email: form.email.trim(),
        city: form.city.trim(),
        notes: form.notes.trim(),
        is_active: form.is_active,
      };
      await api(agent ? `/apex/agents/${agent.id}/` : "/apex/agents/", { method: agent ? "PATCH" : "POST", body });
      toast.success(agent ? "Agent updated." : "Agent created.");
      onSaved();
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.errors) {
        const fe: Record<string, string> = {};
        for (const [k, v] of Object.entries(err.errors)) fe[k] = Array.isArray(v) ? v.join(" ") : String(v);
        setErrors(fe);
      } else toast.error(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="apex-panel-surface max-h-[90vh] gap-0 overflow-y-auto p-0 sm:max-w-2xl">
        <div className="h-1 bg-linear-to-r from-primary via-[oklch(0.72_0.08_85)] to-[oklch(0.68_0.12_300)]" />
        <DialogHeader className="border-b border-white/6 px-6 py-5">
          <div className="flex items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[oklch(0.28_0.05_300)] text-[oklch(0.82_0.1_300)] ring-1 ring-[oklch(0.6_0.1_300/0.3)]">
              <HandCoins className="size-5" />
            </span>
            <div className="space-y-1">
              <DialogTitle className="text-xl">{agent ? `Edit ${agent.name}` : "New sales agent"}</DialogTitle>
              <DialogDescription>Who they are, where they work, and whether they are active.</DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <div className="space-y-5 px-6 py-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field label="Full name" error={errors.full_name}>
                <Input className="h-11" placeholder="e.g. Sara Bekele" value={form.full_name} onChange={(e) => set("full_name", e.target.value)} />
              </Field>
            </div>
            <Field label="Phone number" error={errors.phone}>
              <PhoneInput defaultCountry="ET" international value={form.phone} onChange={(v) => set("phone", v)} placeholder="Enter phone number" />
            </Field>
            <Field label="Email (optional)" error={errors.email}>
              <Input className="h-11" type="email" placeholder="name@example.com" value={form.email} onChange={(e) => set("email", e.target.value)} />
            </Field>
            <div className="sm:col-span-2">
              <Field label="City / coverage" error={errors.city} hint="Where this agent finds gyms, for example Hawassa or Addis Ababa, Bole.">
                <Input className="h-11" value={form.city} onChange={(e) => set("city", e.target.value)} />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="Notes" error={errors.notes}>
                <Textarea rows={3} placeholder="Anything apex should remember about this agent" value={form.notes} onChange={(e) => set("notes", e.target.value)} />
              </Field>
            </div>
          </div>
          <label className="flex items-center justify-between rounded-xl border border-white/10 bg-white/3 p-4">
            <span>
              <span className="block text-sm font-medium">Active</span>
              <span className="block text-xs text-muted-foreground">Inactive agents cannot be credited with new gyms.</span>
            </span>
            <Switch checked={form.is_active} onCheckedChange={(v) => set("is_active", v)} />
          </label>
        </div>
        <DialogFooter className="border-t border-white/6 px-6 py-4">
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant="apex" onClick={save} disabled={busy}>
            {busy ? "Saving..." : agent ? "Save changes" : "Create agent"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function AgentsPage() {
  const { can } = useAuth();
  const canCreate = can("agents", "create");
  const canEdit = can("agents", "edit");
  const [editing, setEditing] = useState<Agent | null | undefined>(undefined);
  const [deleting, setDeleting] = useState<Agent | null>(null);
  const agents = useLoad(() => apiAll<Agent>("/apex/agents/"), []);
  const rows = useMemo(() => agents.data ?? [], [agents.data]);
  const activeCount = rows.filter((a) => a.is_active).length;
  const totalGyms = rows.reduce((n, a) => n + a.tenants, 0);
  const topAgent = useMemo(() => [...rows].sort((a, b) => b.tenants - a.tenants)[0], [rows]);

  const columns = useMemo<ColumnDef<Agent>[]>(
    () => [
      {
        id: "agent",
        header: "Agent",
        meta: { label: "Agent" },
        accessorFn: (a) => `${a.name} ${a.phone} ${a.email ?? ""}`,
        cell: ({ row }) => (
          <AgentDetail agent={row.original} canEdit={canEdit} onEdit={() => setEditing(row.original)} onDelete={() => setDeleting(row.original)} />
        ),
      },
      { id: "city", header: "City / coverage", meta: { label: "City / coverage", className: "align-middle" }, accessorFn: (a) => a.city ?? "", cell: ({ row }) => row.original.city || "—" },
      {
        id: "status",
        header: "Status",
        meta: { label: "Status", className: "align-middle" },
        accessorFn: (a) => (a.is_active ? "active" : "inactive"),
        cell: ({ row }) => <StatusPill active={row.original.is_active} />,
      },
      {
        id: "created",
        header: "Created",
        meta: { label: "Created", className: "align-middle" },
        accessorFn: (a) => a.created_at ?? "",
        cell: ({ row }) => <span className="text-muted-foreground">{row.original.created_at ? fmtDateTime(row.original.created_at) : "—"}</span>,
      },
      {
        id: "actions",
        header: "",
        enableHiding: false,
        meta: { className: "align-middle" },
        cell: ({ row }) =>
          canEdit ? (
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="outline" onClick={() => setEditing(row.original)}>
                <Pencil className="mr-1.5 size-3.5" /> Edit
              </Button>
              <Button size="sm" variant="destructive" onClick={() => setDeleting(row.original)}>
                <Trash2 className="mr-1.5 size-3.5" /> Delete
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
        title="Sales agents"
        description={canEdit ? "The agents who bring gyms onto the platform, and the gyms they have brought in." : "Your referred gyms."}
        actions={
          canCreate ? (
            <Button size="sm" variant="apex" onClick={() => setEditing(null)}>
              <Plus className="mr-2 h-4 w-4" /> New agent
            </Button>
          ) : undefined
        }
      />
      {agents.error ? <ApexErrorAlert message={agents.error} /> : null}
      {rows.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard
            label="Sales agents"
            value={rows.length}
            icon={HandCoins}
            accent="violet"
            hint={rows.length === 1 ? "1 agent on the team" : `${rows.length} agents on the team`}
            footer={
              <div className="flex gap-1.5 text-[11px]">
                <span className="rounded-md bg-emerald-500/10 px-1.5 py-0.5 text-emerald-200">{activeCount} active</span>
                <span className="rounded-md bg-white/6 px-1.5 py-0.5 text-muted-foreground">{rows.length - activeCount} inactive</span>
              </div>
            }
          />
          <StatCard
            label="Gyms referred"
            value={totalGyms}
            icon={Building2}
            accent="amber"
            hint={totalGyms ? `Top agent brought ${Math.round(((topAgent?.tenants ?? 0) / totalGyms) * 100)}% of them` : "No gyms credited yet"}
            footer={
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/8">
                <div className="h-full rounded-full bg-[oklch(0.78_0.12_75)] transition-all duration-700" style={{ width: `${totalGyms ? ((topAgent?.tenants ?? 0) / totalGyms) * 100 : 0}%` }} />
              </div>
            }
          />
          <StatCard
            label="Top performer"
            value={topAgent?.tenants ? topAgent.name : "—"}
            valueClassName="truncate text-xl leading-snug"
            icon={Trophy}
            accent="sky"
            hint={topAgent?.tenants ? `${topAgent.tenants} gym${topAgent.tenants === 1 ? "" : "s"} brought in` : "No gyms credited yet"}
            footer={
              topAgent?.tenants ? (
                <span className="inline-flex items-center gap-2 text-[11px] text-muted-foreground">
                  <Avatar name={topAgent.name} />
                  {topAgent.city || "No coverage set"}
                </span>
              ) : null
            }
          />
        </div>
      ) : null}
      <ApexPanel contentClassName="p-4 sm:p-6">
        {agents.loading && !agents.data ? (
          <ApexTableSkeleton cols={5} />
        ) : rows.length === 0 ? (
          <ApexEmptyState
            icon={HandCoins}
            title="No sales agents yet"
            description={canCreate ? "Create an agent so gyms can be credited to them." : undefined}
          />
        ) : (
          <ApexDataTable data={rows} columns={columns} noun="agents" pageSize={10} showToolbar searchPlaceholder="Search name, phone, city…" />
        )}
      </ApexPanel>

      {editing !== undefined ? <AgentDialog key={editing?.id ?? "new"} agent={editing} onClose={() => setEditing(undefined)} onSaved={agents.reload} /> : null}

      <AlertDialog open={Boolean(deleting)} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleting?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This can&apos;t be undone. An agent who already brought in a gym can&apos;t be deleted; set them inactive instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={async () => {
                if (!deleting) return;
                try {
                  await api(`/apex/agents/${deleting.id}/`, { method: "DELETE" });
                  toast.success("Agent deleted.");
                  agents.reload();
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
