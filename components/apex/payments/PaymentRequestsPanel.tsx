"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { Building2, Check, ChevronLeft, ChevronRight, Clock3, Copy, GitBranch, Hash, Landmark, ShieldX, UserCircle2, Users, X, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ApexErrorAlert } from "@/components/apex/layout/ApexErrorAlert";
import { ApexTableSkeleton } from "@/components/apex/layout/ApexTableSkeleton";
import { StatusBadge } from "@/components/console/common";
import { api, apiAll, errorText } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApexDashboard } from "@/lib/apex/dashboard-context";
import { etb, fmtDate, fmtDateTime, titleCase } from "@/lib/format";
import { MODULES, type Agent, type ApexPayment, type Tenant } from "@/lib/types";
import { useLoad } from "@/lib/use-load";
import { cn } from "@/lib/utils";

/** A gym that registered itself on the staff app and sent its setup payment. */
type GymSignup = {
  id: number;
  status: "pending" | "approved" | "rejected";
  gym_name: string;
  branch_name: string;
  is_main: boolean;
  tin: string;
  modules: string[];
  member_limit: number;
  logo_url: string;
  manager_username: string;
  setup_fee: string;
  yearly_fee: string;
  method: "telebirr" | "cbe" | "other";
  reference: string;
  submitted_at: string;
  rejected_reference: string;
  decision_note: string;
};

/** "signups" is new gyms only; "setup" adds the setup fees of existing gyms; "yearly" is yearly fees. */
export type RequestsView = "signups" | "setup" | "yearly";

/** One card: a gym sign-up, or a payment sent by a gym already on the platform. */
type PaymentRequest = {
  key: string;
  status: "pending" | "approved" | "rejected";
  title: string;
  subtitle: string;
  logo: string;
  href?: string;
  tags: { label: string; variant: "secondary" | "warning" }[];
  facts: { label: string; value: string; icon: LucideIcon; tone: keyof typeof FACT_TONES; mono?: boolean }[];
  modules: string[];
  amounts: { label: string; hint: string; value: string }[];
  method: string;
  reference: string;
  sentAt: string;
  note: string;
  /** What the confirm and reject dialogs call the fee. */
  fee: string;
  approveTitle: string;
  approveText: string;
  approveLabel: string;
  approved: string;
  url: string;
};

const METHOD: Record<string, string> = { telebirr: "Telebirr", cbe: "Commercial Bank of Ethiopia", other: "Other", cash: "Cash" };
const PAGE_SIZE = 6;
const FILTERS = ["all", "pending", "approved", "rejected"] as const;

const TILES = [
  { key: "pending", label: "Pending review", box: "border-amber-500/25 bg-linear-to-br from-amber-500/16 to-amber-500/4", text: "text-amber-200/90", icon: Clock3 },
  { key: "approved", label: "Approved", box: "border-emerald-500/25 bg-linear-to-br from-emerald-500/16 to-emerald-500/4", text: "text-emerald-200/90", icon: Check },
  { key: "rejected", label: "Rejected", box: "border-rose-500/25 bg-linear-to-br from-rose-500/16 to-rose-500/4", text: "text-rose-200/90", icon: X },
] as const;

const VIEWS = {
  signups: {
    title: "Gym signup snapshot",
    about: "Gyms that registered themselves. Review pending setup fees, then track approved and rejected outcomes.",
    approved: "Setup fee cleared",
    noun: "gym sign-ups",
  },
  setup: {
    title: "Gym setup snapshot",
    about: "New gym sign-ups and setup fees from existing gyms, free trials included. Review pending payments, then track the outcomes.",
    approved: "Setup fee cleared",
    noun: "setup payments",
  },
  yearly: {
    title: "Yearly payment snapshot",
    about: "Yearly subscription fees sent by gyms. Review pending payments, then track approved and rejected outcomes.",
    approved: "Yearly fee cleared",
    noun: "yearly payments",
  },
} as const;

const FACT_TONES = {
  sky: "bg-sky-500/15 text-sky-300 ring-sky-500/25",
  violet: "bg-violet-500/15 text-violet-300 ring-violet-500/25",
  emerald: "bg-emerald-500/15 text-emerald-300 ring-emerald-500/25",
  amber: "bg-amber-500/15 text-amber-300 ring-amber-500/25",
};

function Fact({ icon: Icon, label, children, mono, tone }: { icon: LucideIcon; label: string; children: ReactNode; mono?: boolean; tone: keyof typeof FACT_TONES }) {
  return (
    <div className="flex min-w-0 items-start gap-2.5 rounded-xl border border-white/8 bg-white/3 p-2.5">
      <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg ring-1", FACT_TONES[tone])}>
        <Icon className="size-4" />
      </span>
      <div className="min-w-0">
        <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
        <p className={cn("mt-0.5 text-sm font-medium wrap-break-word", mono && "font-mono tracking-wide")}>{children}</p>
      </div>
    </div>
  );
}

function Amount({ label, hint, value, strong }: { label: string; hint: string; value: string; strong?: boolean }) {
  return (
    <div className={cn("rounded-xl border bg-linear-to-br px-4 py-3.5", strong ? "border-amber-400/35 from-amber-500/22 to-amber-500/4" : "border-violet-400/30 from-violet-500/18 to-violet-500/4")}>
      <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
      <p className={cn("mt-1 text-xl font-semibold tabular-nums tracking-tight", strong ? "text-amber-200" : "text-violet-200")}>{etb(value)}</p>
      <p className="text-[11px] text-muted-foreground">{hint}</p>
    </div>
  );
}

function GymMark({ request, className }: { request: PaymentRequest; className?: string }) {
  return request.logo ? (
    // eslint-disable-next-line @next/next/no-img-element -- the gym's uploaded logo
    <img src={request.logo} alt="" className={cn("shrink-0 rounded-2xl border border-white/10 bg-white object-contain p-1", className)} />
  ) : (
    <span className={cn("grid shrink-0 place-items-center rounded-2xl bg-primary/15 text-lg font-semibold text-primary ring-1 ring-primary/25", className)}>
      {request.title.slice(0, 1).toUpperCase()}
    </span>
  );
}

const CHIP_TONES = [
  "border-sky-400/30 bg-sky-500/12 text-sky-200",
  "border-emerald-400/30 bg-emerald-500/12 text-emerald-200",
  "border-violet-400/30 bg-violet-500/12 text-violet-200",
  "border-amber-400/30 bg-amber-500/12 text-amber-200",
  "border-rose-400/30 bg-rose-500/12 text-rose-200",
  "border-teal-400/30 bg-teal-500/12 text-teal-200",
];

function RejectDialog({ request, onClose, onReject }: { request: PaymentRequest; onClose: () => void; onReject: (note: string) => Promise<void> }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const reasons = ["The transfer was not found with this reference.", `The amount received does not match the ${request.fee}.`, "The reference number is incorrect or incomplete."];

  async function submit() {
    setBusy(true);
    try {
      await onReject(note.trim());
      onClose();
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="apex-panel-surface gap-0 overflow-hidden p-0 sm:max-w-lg">
        <div className="h-1 bg-linear-to-r from-destructive via-[oklch(0.7_0.14_40)] to-[oklch(0.72_0.12_75)]" />
        <DialogHeader className="border-b border-white/6 px-6 py-5">
          <div className="flex items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-destructive/15 text-destructive ring-1 ring-destructive/30">
              <ShieldX className="size-5" />
            </span>
            <div className="space-y-1">
              <DialogTitle className="text-xl">Reject {request.fee} payment</DialogTitle>
              <DialogDescription>The gym sees your reason and can send its payment details again.</DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <div className="apex-sheet-scroll max-h-[65vh] space-y-4 overflow-y-auto px-6 py-5">
          <div className="flex items-start gap-3 rounded-xl border border-white/8 bg-white/3 p-3.5">
            <GymMark request={request} className="size-11" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{request.title}</p>
              <p className="text-xs text-muted-foreground">{request.subtitle}</p>
              <p className="mt-1.5 text-sm">
                <span className="font-semibold tabular-nums">{etb(request.amounts[0].value)}</span>
                <span className="text-muted-foreground"> via {request.method}</span>
              </p>
              <p className="font-mono text-xs break-all text-muted-foreground">{request.reference}</p>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Quick reasons</p>
            <div className="flex flex-wrap gap-2">
              {reasons.map((r) => (
                <button
                  key={r}
                  type="button"
                  aria-pressed={note === r}
                  onClick={() => setNote(r)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-left text-xs transition-colors",
                    note === r ? "border-destructive/50 bg-destructive/15 text-foreground" : "border-white/10 bg-white/3 text-muted-foreground hover:border-white/20 hover:text-foreground",
                  )}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reject-note" className="text-sm font-medium">
              Reason <span className="text-destructive">*</span>
            </label>
            <Textarea id="reject-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={240} rows={4} className="min-h-28 resize-none" placeholder="Tell the gym what to fix…" />
            <p className="flex justify-between text-[11px] text-muted-foreground">
              <span>{note.trim() ? "The gym will read this exactly as written." : "A reason is required."}</span>
              <span className="tabular-nums">{note.length}/240</span>
            </p>
          </div>
        </div>
        <DialogFooter className="border-t border-white/6 px-6 py-4">
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant="destructive" className="min-w-36 gap-1.5" disabled={busy || !note.trim()} onClick={submit}>
            <X className="size-3.5" />
            {busy ? "Rejecting…" : "Reject payment"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** What a page needs to know to place this panel without stacking an empty state under (or over) it. */
export type GymSignupCounts = { loaded: boolean; total: number; pending: number };

function fromSignup(s: GymSignup): PaymentRequest {
  return {
    key: `signup-${s.id}`,
    status: s.status,
    title: s.gym_name,
    subtitle: s.branch_name,
    logo: s.logo_url,
    tags: [{ label: "New gym", variant: "secondary" }, ...(s.is_main ? [{ label: "Main branch", variant: "secondary" as const }] : [])],
    facts: [
      { label: "TIN", value: s.tin, icon: Hash, tone: "sky", mono: true },
      { label: "Manager", value: s.manager_username, icon: UserCircle2, tone: "violet" },
      { label: "Member limit", value: `Up to ${s.member_limit.toLocaleString()}`, icon: Users, tone: "emerald" },
      { label: "Sent", value: fmtDateTime(s.submitted_at), icon: Clock3, tone: "amber" },
    ],
    modules: s.modules,
    amounts: [
      { label: "Setup fee", hint: "Check this transfer", value: s.setup_fee },
      { label: "Yearly fee", hint: "Due at the end of the year", value: s.yearly_fee },
    ],
    method: METHOD[s.method] ?? titleCase(s.method),
    reference: s.reference,
    sentAt: s.submitted_at,
    note: s.decision_note,
    fee: "setup fee",
    approveTitle: `Approve ${s.gym_name}?`,
    approveText: `Confirm you received the setup fee of ${etb(s.setup_fee)} with reference ${s.reference}. The gym is added to AuraFit tenants and its manager can sign in. The yearly fee falls due at the end of the year.`,
    approveLabel: "Approve gym",
    approved: `${s.gym_name} approved and added to AuraFit tenants.`,
    url: `/apex/gym-signups/${s.id}`,
  };
}

function fromPayment(p: ApexPayment, kind: "setup" | "yearly", byId: Map<number, Tenant>, agents: Map<number, string>): PaymentRequest | null {
  const lines = p.lines.filter((l) => l.kind === kind);
  if (lines.length === 0) return null;
  // Matched by id: two gyms can have branches with the same name.
  const branches = [...new Map(lines.map((l) => [l.tenant, l.tenant_name])).entries()];
  const tenants = branches.map(([id]) => byId.get(id)).filter((t): t is Tenant => Boolean(t));
  const first = tenants[0];
  const names = branches.map(([, name]) => name).join(", ");
  const title = first?.owner_group_name ?? names;
  const amount = String(lines.reduce((sum, l) => sum + Number(l.amount), 0));
  const fee = kind === "setup" ? "setup fee" : "yearly fee";
  const trialEnd = kind === "setup" ? tenants.find((t) => t.free_trial_ends_at)?.free_trial_ends_at : null;
  const agent = [...new Set(tenants.map((t) => agents.get(t.sales_agent ?? -1)).filter(Boolean))].join(", ");
  const paidBy = p.paid_by_name ? `${p.paid_by_name}${p.paid_by_role ? ` (${titleCase(p.paid_by_role)})` : ""}` : "—";
  return {
    key: `payment-${p.id}`,
    status: p.status === "submitted" ? "pending" : p.status,
    title,
    subtitle: names,
    logo: first?.logo_url ?? "",
    href: first ? `/tenants/${first.tin}` : undefined,
    tags: [{ label: "Existing gym", variant: "secondary" }, ...(trialEnd ? [{ label: "Free trial", variant: "warning" as const }] : [])],
    facts: [
      { label: "TIN", value: [...new Set(tenants.map((t) => t.tin))].join(", ") || "—", icon: Hash, tone: "sky", mono: true },
      { label: "Paid by", value: paidBy, icon: UserCircle2, tone: "violet" },
      trialEnd
        ? { label: "Trial ends", value: fmtDate(trialEnd), icon: Users, tone: "emerald" }
        : { label: "Sales agent", value: agent || "—", icon: Users, tone: "emerald" },
      { label: "Sent", value: fmtDateTime(p.created_at), icon: Clock3, tone: "amber" },
    ],
    modules: first?.modules ?? [],
    amounts: [
      { label: kind === "setup" ? "Setup fee" : "Yearly fee", hint: branches.length > 1 ? `${branches.length} branches together` : "Check this transfer", value: amount },
      ...(kind === "setup" && tenants.length
        ? [{ label: "Yearly fee", hint: "Charged every year", value: String(tenants.reduce((sum, t) => sum + Number(t.yearly_fee), 0)) }]
        : []),
    ],
    method: METHOD[p.method] ?? titleCase(p.method),
    reference: p.reference || "cash",
    sentAt: p.created_at,
    note: p.decision_note,
    fee,
    approveTitle: `Approve ${title}?`,
    approveText: `Confirm you received the ${fee} of ${etb(amount)} with reference ${p.reference || "cash"}. The invoice is marked paid.`,
    approveLabel: "Approve payment",
    approved: "Payment approved. Invoices marked paid.",
    url: `/apex/payments/${p.id}`,
  };
}

/** Payment requests under status tabs and a snapshot, one card each. */
export function PaymentRequestsPanel({ view = "signups", onCounts }: { view?: RequestsView; onCounts?: (counts: GymSignupCounts) => void }) {
  const { can } = useAuth();
  const { refresh: refreshSummary } = useApexDashboard();
  const meta = VIEWS[view];
  const kind = view === "signups" ? null : view;
  const withSignups = view !== "yearly" && can("platform");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>(view === "signups" ? "all" : "pending");
  const [page, setPage] = useState(0);
  const [approving, setApproving] = useState<PaymentRequest | null>(null);
  const [rejecting, setRejecting] = useState<PaymentRequest | null>(null);
  const [busy, setBusy] = useState(false);
  const signups = useLoad(() => (withSignups ? apiAll<GymSignup>("/apex/gym-signups/") : Promise.resolve([] as GymSignup[])), [withSignups]);
  const payments = useLoad(() => (kind ? apiAll<ApexPayment>("/apex/payments/") : Promise.resolve([] as ApexPayment[])), [kind]);
  const tenants = useLoad(() => (kind ? apiAll<Tenant>("/apex/tenants/").catch(() => [] as Tenant[]) : Promise.resolve([] as Tenant[])), [kind]);
  const agents = useLoad(() => (kind ? apiAll<Agent>("/apex/agents/").catch(() => [] as Agent[]) : Promise.resolve([] as Agent[])), [kind]);

  const byId = new Map((tenants.data ?? []).map((t) => [t.id, t]));
  const agentNames = new Map((agents.data ?? []).map((a) => [a.id, a.name]));
  const all = [
    ...(signups.data ?? []).map(fromSignup),
    ...(kind
      ? (payments.data ?? [])
          // An approved sign-up leaves a payment behind; its sign-up card already shows it.
          .filter((p) => !(withSignups && p.decision_note === "Gym sign-up"))
          .map((p) => fromPayment(p, kind, byId, agentNames))
          .filter((r): r is PaymentRequest => r !== null)
      : []),
  ].sort((a, b) => b.sentAt.localeCompare(a.sentAt));

  const error = signups.error || payments.error;
  const loaded = Boolean(error) || (signups.data != null && payments.data != null && tenants.data != null);
  const total = all.length;
  const pending = all.filter((r) => r.status === "pending").length;
  useEffect(() => {
    onCounts?.({ loaded, total, pending });
  }, [onCounts, loaded, total, pending]);
  // The sign-ups page has its own content and empty state; the payment queues always show the tabs and snapshot.
  if (view === "signups" && (!withSignups || (loaded && !error && total === 0))) return null;
  const count = (f: string) => (f === "all" ? all.length : all.filter((r) => r.status === f).length);
  const matching = filter === "all" ? all : all.filter((r) => r.status === filter);
  const pages = Math.max(1, Math.ceil(matching.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const rows = matching.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);

  function reload() {
    signups.reload();
    payments.reload();
    tenants.reload();
    void refreshSummary(true);
  }

  async function approve() {
    if (!approving) return;
    setBusy(true);
    try {
      await api(`${approving.url}/approve/`, { method: "POST" });
      toast.success(approving.approved);
      setApproving(null);
      reload();
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-4">
      <Tabs value={filter} onValueChange={(v) => {
          setFilter(v as (typeof FILTERS)[number]);
          setPage(0);
        }} className="w-full">
        <TabsList className="h-auto w-full flex-wrap justify-start gap-2.5 rounded-none border-0 bg-transparent p-0 shadow-none">
          {FILTERS.map((f) => (
            <TabsTrigger
              key={f}
              value={f}
              className="apex-tabs-trigger h-11 flex-none gap-2 rounded-xl border border-white/8 bg-white/3 px-3.5 py-2 text-left leading-none shadow-sm transition-all duration-150 hover:border-white/12 hover:bg-white/4.5 data-[state=active]:border-[oklch(0.68_0.05_85/0.28)] data-[state=active]:bg-[oklch(0.24_0.014_265)] data-[state=active]:text-foreground data-[state=active]:shadow-[0_8px_20px_-12px_oklch(0.88_0.06_85/0.45)]"
            >
              <span className="text-sm font-medium tracking-tight">{f.charAt(0).toUpperCase() + f.slice(1)}</span>
              <span className="rounded-full bg-black/10 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-muted-foreground dark:bg-white/10">{count(f)}</span>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="flex flex-col gap-4 rounded-2xl border border-white/8 bg-linear-to-r from-background/95 via-background/82 to-background/95 px-4 py-4 shadow-sm sm:px-5">
        <div className="flex items-start gap-3">
          <div className="rounded-2xl border border-[oklch(0.68_0.05_85/0.16)] bg-[oklch(0.68_0.05_85/0.08)] p-2.5">
            <Building2 className="h-4.5 w-4.5 text-[oklch(0.82_0.05_85)]" />
          </div>
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold tracking-tight text-foreground">{meta.title}</h2>
              <Badge variant="secondary">{new Date().toLocaleDateString(undefined, { month: "long", year: "numeric" })}</Badge>
              <Badge variant="outline">{filter === "all" ? "All statuses" : filter.charAt(0).toUpperCase() + filter.slice(1)}</Badge>
            </div>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">{meta.about}</p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {TILES.map((t) => (
            <div key={t.key} className={cn("relative overflow-hidden rounded-xl border px-3.5 py-3", t.box)}>
              <t.icon className={cn("absolute right-3 top-3 size-5 opacity-60", t.text)} />
              <p className={cn("text-[11px] font-medium uppercase tracking-[0.16em]", t.text)}>{t.label}</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">{count(t.key)}</p>
              <p className="mt-1 text-xs text-muted-foreground">{t.key === "pending" ? "Waiting for Apex action" : t.key === "approved" ? meta.approved : "Need a corrected payment resubmit"}</p>
            </div>
          ))}
        </div>
      </div>

      {error ? <ApexErrorAlert message={error} /> : null}
      {!loaded ? (
        <ApexTableSkeleton cols={5} />
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 bg-white/2 px-6 py-8 text-center text-sm text-muted-foreground">
          No {filter === "all" ? "" : filter} {meta.noun}.
        </div>
      ) : (
        <ul className={cn("grid gap-4", rows.length > 1 && "2xl:grid-cols-2")}>
          {rows.map((r) => (
            <li
              key={r.key}
              className={cn(
                "apex-panel-surface flex flex-col overflow-hidden rounded-2xl border-2 shadow-lg",
                r.status === "approved" ? "border-emerald-500/25" : r.status === "rejected" ? "border-rose-500/25" : "border-amber-400/25",
              )}
            >
              <div
                className={cn(
                  "h-1 bg-linear-to-r",
                  r.status === "approved"
                    ? "from-emerald-500/80 to-[oklch(0.65_0.1_195)]"
                    : r.status === "rejected"
                      ? "from-destructive/80 to-[oklch(0.7_0.14_40)]"
                      : "from-[oklch(0.78_0.08_85)] via-[oklch(0.65_0.1_195)] to-[oklch(0.62_0.1_300)]",
                )}
              />
              <div
                className={cn(
                  "flex flex-wrap items-start gap-4 border-b border-white/6 bg-linear-to-r to-transparent px-5 py-4",
                  r.status === "approved" ? "from-emerald-500/14" : r.status === "rejected" ? "from-rose-500/14" : "from-amber-500/14 via-teal-500/8",
                )}
              >
                <GymMark request={r} className="size-14" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-lg font-semibold tracking-tight">
                    {r.href ? (
                      <Link href={r.href} className="transition-colors hover:text-[oklch(0.82_0.04_85)]">
                        {r.title}
                      </Link>
                    ) : (
                      r.title
                    )}
                  </p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <GitBranch className="size-3.5" /> {r.subtitle}
                    </span>
                    {r.tags.map((t) => (
                      <Badge key={t.label} variant={t.variant} className="text-[10px]">
                        {t.label}
                      </Badge>
                    ))}
                  </div>
                </div>
                <StatusBadge status={r.status} />
              </div>

              <div className="flex-1 space-y-4 px-5 py-4">
                <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2 xl:grid-cols-4">
                  {r.facts.map((f) => (
                    <Fact key={f.label} tone={f.tone} icon={f.icon} label={f.label} mono={f.mono}>
                      {f.value}
                    </Fact>
                  ))}
                </div>

                {r.modules.length ? (
                  <div className="space-y-2">
                    <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">Modules · {r.modules.length}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {r.modules.map((m, i) => (
                        <span key={m} className={cn("rounded-lg border px-2.5 py-1 text-xs font-medium", CHIP_TONES[i % CHIP_TONES.length])}>
                          {MODULES.find((x) => x.key === m)?.label ?? m}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}

                <div className={cn("grid gap-3", r.amounts.length > 1 && "sm:grid-cols-2")}>
                  {r.amounts.map((a, i) => (
                    <Amount key={a.label} label={a.label} hint={a.hint} value={a.value} strong={i === 0} />
                  ))}
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-dashed border-teal-400/35 bg-teal-500/8 px-3.5 py-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[oklch(0.3_0.05_195)] text-[oklch(0.9_0.04_195)]">
                    <Landmark className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-muted-foreground">{r.method} · transfer reference</p>
                    <p className="font-mono text-sm font-medium break-all">{r.reference}</p>
                  </div>
                  <Button size="sm" variant="outline" className="shrink-0 gap-1.5" onClick={() => navigator.clipboard.writeText(r.reference).then(() => toast.success("Reference copied."))}>
                    <Copy className="size-3.5" /> Copy
                  </Button>
                </div>

                {r.status === "rejected" && r.note ? (
                  <p className="rounded-xl border border-destructive/25 bg-destructive/8 px-3.5 py-2.5 text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">Rejected:</span> {r.note}
                  </p>
                ) : null}
              </div>

              {r.status === "pending" && can("platform", "approve") ? (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/6 bg-white/2 px-5 py-3.5">
                  <p className="text-xs text-muted-foreground">Verify the money arrived before approving.</p>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" className="min-w-24 gap-1.5 border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => setRejecting(r)}>
                      <X className="size-3.5" /> Reject
                    </Button>
                    <Button size="sm" variant="success" className="min-w-28 gap-1.5" onClick={() => setApproving(r)}>
                      <Check className="size-3.5" /> Approve
                    </Button>
                  </div>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      {pages > 1 ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            Showing {current * PAGE_SIZE + 1}–{current * PAGE_SIZE + rows.length} of {matching.length}
          </p>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" className="gap-1" disabled={current === 0} onClick={() => setPage(current - 1)}>
              <ChevronLeft className="size-3.5" /> Previous
            </Button>
            <span className="text-xs tabular-nums text-muted-foreground">
              {current + 1} / {pages}
            </span>
            <Button size="sm" variant="outline" className="gap-1" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>
              Next <ChevronRight className="size-3.5" />
            </Button>
          </div>
        </div>
      ) : null}

      <Dialog open={Boolean(approving)} onOpenChange={(o) => !o && !busy && setApproving(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{approving?.approveTitle}</DialogTitle>
            <DialogDescription>{approving?.approveText}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" disabled={busy} onClick={() => setApproving(null)}>Cancel</Button>
            <Button variant="success" disabled={busy} onClick={approve}>{busy ? "Approving..." : approving?.approveLabel}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {rejecting ? (
        <RejectDialog
          key={rejecting.key}
          request={rejecting}
          onClose={() => setRejecting(null)}
          onReject={async (note) => {
            await api(`${rejecting.url}/reject/`, { method: "POST", body: { note } });
            toast.success("Payment rejected.");
            reload();
          }}
        />
      ) : null}
    </section>
  );
}
