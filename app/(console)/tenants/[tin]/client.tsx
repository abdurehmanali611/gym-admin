"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertTriangle,
  Building2,
  CalendarClock,
  ArrowUpRight,
  GitBranch,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  Layers3,
  Lock,
  LockOpen,
  MessageCircle,
  Pause,
  Shield,
  Star,
  ShieldCheck,
  UserCircle2,
  Users,
  Wallet,
  Eye,
  EyeOff,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, api, apiAll, errorText } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { etb, fmtDate } from "@/lib/format";
import { type Agent, type ApexPayment, type AuditRow, type Invoice, type OwnerRow, type Page, type PricingRule, type StaffUser, type Tenant } from "@/lib/types";
import { useLoad } from "@/lib/use-load";
import { ApexPageLoader } from "@/components/apex/ApexPageLoader";
import { ApexPageHeader } from "@/components/apex/layout/ApexPageHeader";
import { ApexErrorAlert } from "@/components/apex/layout/ApexErrorAlert";
import { ApexEmptyState } from "@/components/apex/layout/ApexEmptyState";
import { ApexInfoBanner } from "@/components/apex/layout/ApexInfoBanner";
import { ApexTenantStaffTable } from "@/components/apex/tenant/ApexTenantStaffTable";
import { ApexPortfolioOwnerPanel } from "@/components/apex/tenant/ApexPortfolioOwnerPanel";
import { ApexTenantModulesEditor } from "@/components/apex/tenant/ApexTenantModulesEditor";
import { ApexTenantBillingSettings } from "@/components/apex/tenant/ApexTenantBillingSettings";
import { ApexTenantReporting } from "@/components/apex/tenant/ApexTenantReporting";
import { ApexTenantBillingActions } from "@/components/apex/tenant/ApexTenantBillingActions";
import { ApexTenantPaymentsTable } from "@/components/apex/tenant/ApexTenantPaymentsTable";
import { toTenantPayments } from "@/lib/apex/tenantReporting";
import { ApexTenantSectionNav, type TenantTabId } from "@/components/apex/tenant/ApexTenantSectionNav";
import { ApexTenantTabShell } from "@/components/apex/tenant/ApexTenantTabShell";
import { useApexDashboard } from "@/lib/apex/dashboard-context";
import { StatusBadge } from "@/components/console/common";
import { cn } from "@/lib/utils";

function SummaryStrip({ tenant, staffCount, agentName, managers }: { tenant: Tenant; staffCount: number | null; agentName: string; managers: string }) {
  const gymName = tenant.owner_group_name ?? tenant.name;
  const items = [
    { label: "Setup fee", value: etb(tenant.setup_fee), sub: "Billed once per branch", icon: Wallet, tone: "bg-[oklch(0.32_0.05_85)] text-[oklch(0.9_0.05_85)] ring-1 ring-[oklch(0.7_0.08_85/0.35)]" },
    { label: "Yearly fee", value: etb(tenant.yearly_fee), sub: "Per branch, per year", icon: Building2, tone: "bg-[oklch(0.28_0.05_195)] text-[oklch(0.9_0.04_195)] ring-1 ring-[oklch(0.62_0.12_195/0.35)]" },
    { label: "Member limit", value: String(tenant.member_limit), sub: "Active members allowed", icon: CalendarClock, tone: "bg-[oklch(0.3_0.05_300)] text-[oklch(0.92_0.04_300)] ring-1 ring-[oklch(0.62_0.1_300/0.35)]" },
    { label: "Staff", value: staffCount == null ? "—" : String(staffCount), sub: `Limit ${tenant.staff_limit}`, icon: Users, tone: "bg-[oklch(0.28_0.05_155)] text-[oklch(0.9_0.04_155)] ring-1 ring-[oklch(0.62_0.12_155/0.35)]" },
  ];
  return (
    <div className="apex-tenant-summary-strip apex-panel-surface relative overflow-hidden rounded-2xl border border-white/8">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-16 -top-20 h-56 w-56 rounded-full bg-[oklch(0.55_0.08_85/0.14)] blur-3xl" />
        <div className="absolute -right-10 top-0 h-48 w-48 rounded-full bg-[oklch(0.5_0.08_195/0.12)] blur-3xl" />
      </div>
      <div className="relative h-1 bg-linear-to-r from-[oklch(0.78_0.08_85)] via-[oklch(0.65_0.1_195)] to-[oklch(0.62_0.1_300)]" />
      <div className="relative space-y-5 p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-white/5 shadow-[inset_0_1px_0_oklch(1_0_0/0.08)]">
              {tenant.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={tenant.logo_url} alt="" className="h-full w-full object-cover" />
              ) : (
                <Building2 className="h-6 w-6 text-[oklch(0.82_0.05_85)]" />
              )}
            </div>
            <div className="min-w-0 space-y-2">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[oklch(0.75_0.04_85)]">Gym profile</p>
                <h2 className="truncate text-xl font-semibold tracking-tight text-foreground sm:text-2xl">{gymName}</h2>
                <p className="mt-0.5 font-mono text-xs text-muted-foreground">TIN {tenant.tin}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={tenant.status} />
                {tenant.city ? <Badge variant="outline">{tenant.city}</Badge> : null}
              </div>
            </div>
          </div>
          <div className="shrink-0 rounded-xl border border-white/8 bg-black/20 px-3.5 py-2.5 backdrop-blur-sm">
            <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Manager group</p>
            <p className="mt-0.5 max-w-52 truncate text-sm font-semibold text-foreground">{managers || "No manager yet"}</p>
            <p className="mt-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Sales agent</p>
            <p className="mt-0.5 text-sm text-muted-foreground">{agentName || "—"}</p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.label} className="group rounded-xl border border-white/8 bg-white/3 p-3.5 transition-colors hover:border-white/14 hover:bg-white/5">
                <div className="flex items-start gap-3">
                  <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", item.tone)}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{item.label}</p>
                    <p className="mt-0.5 truncate text-sm font-semibold tabular-nums tracking-tight text-foreground">{item.value}</p>
                    <p className="truncate text-[11px] text-muted-foreground">{item.sub}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

type BranchForm = { id?: number; name: string; tin: string; is_main: boolean; member_limit: string; manager_username: string; manager_password: string };

function BranchDialog({ initial, onClose, onSave }: { initial: BranchForm; onClose: () => void; onSave: (f: BranchForm) => Promise<void> }) {
  const [f, setF] = useState<BranchForm>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const wasMain = Boolean(initial.id) && initial.is_main;
  const [hadManager, setHadManager] = useState(false);
  const [showPw, setShowPw] = useState(false);

  // Editing: show the branch's current manager username (the password is never shown).
  useEffect(() => {
    if (!initial.id) return;
    let live = true;
    apiAll<StaffUser>("/staff/", { tenant: initial.id })
      .then((rows) => {
        const m = rows.find((u) => u.role === "manager");
        if (live && m) {
          setHadManager(true);
          setF((p) => (p.manager_username ? p : { ...p, manager_username: m.username }));
        }
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [initial.id]);

  async function save() {
    const e: Record<string, string> = {};
    if (!f.name.trim()) e.name = "Enter the branch name.";
    if (!/^\d{10}$/.test(f.tin)) e.tin = "TIN must be exactly 10 digits.";
    if (!(Number(f.member_limit) >= 1)) e.member_limit = "Enter a member limit of at least 1.";
    const needManager = !initial.id || !hadManager;
    if (needManager && !f.manager_username.trim()) e.manager_username = "Enter the manager username.";
    if (needManager && f.manager_password.length < 8) e.manager_password = "Password must be at least 8 characters.";
    if (!needManager && f.manager_password && f.manager_password.length < 8) e.manager_password = "Password must be at least 8 characters.";
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      await onSave({ ...f, name: f.name.trim(), manager_username: f.manager_username.trim() });
      onClose();
    } catch (err) {
      const fe: Record<string, string> = {};
      if (err instanceof ApiError && err.errors) for (const [k, v] of Object.entries(err.errors)) fe[k] = Array.isArray(v) ? v.join(" ") : String(v);
      if (Object.keys(fe).length) setErrors(fe);
      else toast.error(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="apex-panel-surface gap-0 p-0 sm:max-w-xl">
        <div className="h-1 bg-linear-to-r from-primary via-[oklch(0.72_0.08_85)] to-[oklch(0.68_0.12_300)]" />
        <DialogHeader className="border-b border-white/6 px-6 py-5">
          <div className="flex items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[oklch(0.28_0.05_300)] text-[oklch(0.82_0.1_300)] ring-1 ring-[oklch(0.6_0.1_300/0.3)]">
              <GitBranch className="size-5" />
            </span>
            <div className="space-y-1">
              <DialogTitle className="text-xl">{initial.id ? "Edit branch" : "New branch"}</DialogTitle>
              <DialogDescription>
                {initial.id ? "Change the branch name, TIN, member limit, manager login or which branch is the main one." : "Adds a branch to this tenant with the main branch's modules. Its fees are priced from the pricing catalog."}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <div className="apex-sheet-scroll max-h-[68vh] space-y-4 overflow-y-auto px-6 py-5">
          <section className="space-y-4 rounded-xl border border-white/8 bg-white/3 p-4">
            <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              <Building2 className="size-3.5" /> Branch details
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-sm font-medium" htmlFor="bd-name">
                  Branch name
                </label>
                <Input id="bd-name" className="h-10" placeholder="e.g. Piassa branch" value={f.name} onChange={(e) => setF((p) => ({ ...p, name: e.target.value }))} />
                {errors.name ? <p className="text-xs text-destructive">{errors.name}</p> : null}
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium" htmlFor="bd-tin">
                  TIN number
                </label>
                <Input id="bd-tin" className="h-10 font-mono tracking-wider" inputMode="numeric" maxLength={10} placeholder="0000000000" value={f.tin} onChange={(e) => setF((p) => ({ ...p, tin: e.target.value.replace(/\D/g, "") }))} />
                <p className={cn("text-xs", errors.tin ? "text-destructive" : "text-muted-foreground")}>{errors.tin ?? "10 digits, unique per branch."}</p>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium" htmlFor="bd-limit">
                  Max member limit
                </label>
                <Input id="bd-limit" className="h-10 tabular-nums" type="number" min={1} value={f.member_limit} onChange={(e) => setF((p) => ({ ...p, member_limit: e.target.value }))} />
                <p className={cn("text-xs", errors.member_limit ? "text-destructive" : "text-muted-foreground")}>{errors.member_limit ?? "Fees follow the pricing catalog."}</p>
              </div>
            </div>
          </section>

          <section className="space-y-4 rounded-xl border border-white/8 bg-white/3 p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                <UserCircle2 className="size-3.5" /> Branch manager
              </p>
              {initial.id ? <Badge variant="outline">{hadManager ? "Has a manager" : "No manager yet"}</Badge> : null}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-sm font-medium" htmlFor="bd-mu">
                  Username
                </label>
                <Input id="bd-mu" className="h-10" autoComplete="off" placeholder="e.g. bole.manager" value={f.manager_username} onChange={(e) => setF((p) => ({ ...p, manager_username: e.target.value }))} />
                {errors.manager_username ? <p className="text-xs text-destructive">{errors.manager_username}</p> : null}
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium" htmlFor="bd-mp">
                  Password
                </label>
                <div className="relative">
                  <Input
                    id="bd-mp"
                    className="h-10 pr-10"
                    type={showPw ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder={initial.id && hadManager ? "Leave blank to keep" : "At least 8 characters"}
                    value={f.manager_password}
                    onChange={(e) => setF((p) => ({ ...p, manager_password: e.target.value }))}
                  />
                  <button type="button" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? "Hide password" : "Show password"} className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground hover:text-foreground">
                    {showPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                {errors.manager_password ? <p className="text-xs text-destructive">{errors.manager_password}</p> : null}
              </div>
            </div>
            {errors.manager ? <p className="text-xs text-destructive">{errors.manager}</p> : null}
            <p className="text-xs leading-relaxed text-muted-foreground">Signs in to gym-user for this branch and must change the password at first sign-in.</p>
          </section>

          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-white/8 bg-white/3 p-4">
            <span className="flex items-start gap-3">
              <Star className="mt-0.5 size-4 shrink-0 text-[oklch(0.82_0.1_85)]" />
              <span>
                <span className="block text-sm font-medium">Make it the main branch</span>
                <span className="block text-xs text-muted-foreground">
                  {wasMain ? "This is the main branch. Make another branch the main one to change it." : "The branch that is currently main loses the status."}
                </span>
              </span>
            </span>
            <Switch checked={f.is_main} disabled={wasMain} onCheckedChange={(v) => setF((p) => ({ ...p, is_main: v }))} />
          </label>
          {errors.is_main ? <p className="text-xs text-destructive">{errors.is_main}</p> : null}
          {errors.non_field_errors ? <p className="text-sm text-destructive">{errors.non_field_errors}</p> : null}
        </div>
        <DialogFooter className="border-t border-white/6 px-6 py-4">
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant="apex" onClick={save} disabled={busy}>
            {busy ? "Saving..." : initial.id ? "Save changes" : "Add branch"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function TenantDetailPage() {
  const { tin } = useParams<{ tin: string }>();
  const router = useRouter();
  const { can } = useAuth();
  const { refresh: refreshSummary } = useApexDashboard();
  const [rawTab, setTab] = useState<TenantTabId>("reports");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [payBusy, setPayBusy] = useState<number | null>(null);
  const [staffBusy, setStaffBusy] = useState<number | null>(null);

  const tenantQ = useLoad(async () => {
    const res = await api<Page<Tenant>>("/apex/tenants/", { params: { tin } });
    return res.results[0] ?? null;
  }, [tin]);
  const tenant = tenantQ.data;

  const invoicesQ = useLoad(async () => (tenant && can("apex") ? apiAll<Invoice>("/apex/invoices/", { tenant: tenant.id }) : []), [tenant?.id]);
  const paymentsQ = useLoad(async () => (tenant && can("apex") ? apiAll<ApexPayment>("/apex/payments/") : []), [tenant?.id]);
  const staffQ = useLoad(async () => (tenant && can("staff") ? apiAll<StaffUser>("/staff/", { tenant: tenant.id }) : null), [tenant?.id]);
  const pricingQ = useLoad(async () => (can("platform") ? apiAll<PricingRule>("/apex/pricing-rules/") : []), []);
  const agentsQ = useLoad(async () => (can("agents") ? apiAll<Agent>("/apex/agents/") : []), []);
  const branchesQ = useLoad(async () => (tenant && can("tenants") ? apiAll<Tenant>("/apex/tenants/") : []), [tenant?.id]);
  const rolesQ = useLoad(
    async () => (tenant && can("roles") ? apiAll<{ id: number; name: string; base_role: string; granted: string[] }>("/roles/", { tenant: tenant.id }) : []),
    [tenant?.id],
  );
  const ownersQ = useLoad(async () => (tenant && can("platform") ? apiAll<OwnerRow>("/apex/owners/") : []), [tenant?.id]);
  const auditQ = useLoad(
    async () => {
      if (!tenant || !can("audit")) return [];
      const res = await api<Page<AuditRow>>("/audit/", { params: { tenant: tenant.id } });
      return res.results.slice(0, 8);
    },
    [tenant?.id],
  );

  const [branchEdit, setBranchEdit] = useState<BranchForm | null>(null);
  const [branchDelete, setBranchDelete] = useState<Tenant | null>(null);

  async function patch(body: Record<string, unknown>, ok: string) {
    if (!tenant) return;
    setBusy(true);
    try {
      await api(`/apex/tenants/${tenant.id}/`, { method: "PATCH", body });
      toast.success(ok);
      tenantQ.reload();
      void refreshSummary(true);
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  async function toggleStaffLogin(u: StaffUser) {
    if (!tenant) return;
    setStaffBusy(u.id);
    try {
      await api(`/staff/${u.id}/`, { method: "PATCH", params: { tenant: tenant.id }, body: { is_active: !u.is_active } });
      toast.success(u.is_active ? `${u.username} can no longer sign in.` : `${u.username} can sign in again.`);
      staffQ.reload();
      auditQ.reload();
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setStaffBusy(null);
    }
  }

  async function saveBranch(f: BranchForm) {
    if (!tenant) return;
    if (f.id) {
      const manager: Record<string, string> = {};
      if (f.manager_username) manager.username = f.manager_username;
      if (f.manager_password) manager.password = f.manager_password;
      await api(`/apex/tenants/${f.id}/`, {
        method: "PATCH",
        body: { name: f.name, tin: f.tin, is_main: f.is_main, member_limit: Number(f.member_limit), ...(Object.keys(manager).length ? { manager } : {}) },
      });
      toast.success("Branch updated.");
    } else {
      await api("/apex/tenants/", {
        method: "POST",
        body: { name: f.name, tin: f.tin, owner_group: tenant.owner_group, modules: tenant.modules, member_limit: Number(f.member_limit), is_main: f.is_main, manager: { username: f.manager_username, password: f.manager_password } },
      });
      toast.success("Branch added.");
    }
    branchesQ.reload();
    tenantQ.reload();
    void refreshSummary(true);
  }

  async function deleteBranch(b: Tenant) {
    try {
      await api(`/apex/tenants/${b.id}/`, { method: "DELETE" });
      toast.success(`${b.name} deleted.`);
      branchesQ.reload();
      void refreshSummary(true);
      if (b.id === tenant?.id) router.replace("/tenants");
    } catch (e) {
      toast.error(errorText(e));
    }
  }

  async function decidePayment(id: number, action: "approve" | "reject", note = "") {
    setPayBusy(id);
    try {
      await api(`/apex/payments/${id}/${action}/`, { method: "POST", body: action === "reject" ? { note } : undefined });
      toast.success(action === "approve" ? "Payment approved. Invoices marked paid." : "Payment rejected.");
      paymentsQ.reload();
      invoicesQ.reload();
      auditQ.reload();
      void refreshSummary(true);
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setPayBusy(null);
    }
  }

  async function statusAction(action: "lock" | "unlock" | "suspend" | "activate") {
    if (!tenant) return;
    setBusy(true);
    try {
      await api(`/apex/tenants/${tenant.id}/${action}/`, { method: "POST", body: { reason: reason.trim() } });
      toast.success("Updated");
      setReason("");
      tenantQ.reload();
      auditQ.reload();
      void refreshSummary(true);
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  if (tenantQ.loading && !tenant) return <ApexPageLoader label="Loading tenant…" />;
  if (tenantQ.error) return <ApexErrorAlert message={tenantQ.error} />;
  if (!tenant) return <ApexEmptyState icon={Building2} title="Tenant not found" description={`No gym has TIN ${tin}.`} />;

  const canEdit = can("tenants", "edit");
  const gymName = tenant.owner_group_name ?? tenant.name;
  const siblings = (branchesQ.data ?? [])
    .filter((t) => t.owner_group != null && t.owner_group === tenant.owner_group)
    .sort((x, y) => Number(Boolean(y.is_main)) - Number(Boolean(x.is_main)) || x.created_at.localeCompare(y.created_at));
  const isMain = siblings.length === 0 || siblings[0].id === tenant.id; // the main branch sorts first
  // Branches and Owner belong to the main branch; on another branch fall back to Reports.
  const tab: TenantTabId = !isMain && (rawTab === "branches" || rawTab === "owner") ? "reports" : rawTab;
  const managerNames = (staffQ.data ?? [])
    .filter((u) => u.role === "manager")
    .map((u) => [u.first_name, u.last_name].filter(Boolean).join(" ") || u.username)
    .join(", ");
  const invoices = invoicesQ.data ?? [];
  const agentName = (agentsQ.data ?? []).find((a) => a.id === tenant.sales_agent)?.name ?? "";
  const tenantPayments = toTenantPayments(paymentsQ.data ?? [], tenant.id);
  const isActive = tenant.status === "active";
  const isLocked = tenant.status === "locked";
  const isSuspended = tenant.status === "suspended";
  const owners = (ownersQ.data ?? []).filter((o) => o.branches.some((b) => b.tin === tenant.tin));

  return (
    <div className="space-y-6">
      <ApexPageHeader
        title={gymName}
        description={`TIN ${tenant.tin}`}
        breadcrumbs={[{ label: "Tenants", href: "/tenants" }, { label: gymName }]}
        actions={
          isActive && can("support") ? (
            <Button asChild size="sm" variant="apex">
              <Link href={`/support?tin=${encodeURIComponent(tenant.tin)}`}>
                <MessageCircle className="mr-2 h-4 w-4" />
                Open chat
              </Link>
            </Button>
          ) : undefined
        }
      />

      <SummaryStrip tenant={tenant} staffCount={staffQ.data ? staffQ.data.length : null} agentName={agentName} managers={managerNames} />

      {siblings.length > 0 ? (
        <nav aria-label="Branches" className="-mx-1 overflow-x-auto px-1 pb-1">
          <div className="apex-tenant-tab-track inline-flex min-w-full gap-1 p-1.5 sm:min-w-0">
            {siblings.map((b) => {
              const current = b.id === tenant.id;
              return (
                <Link
                  key={b.id}
                  href={`/tenants/${b.tin}`}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "apex-tenant-nav-link group relative inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200",
                    current ? "apex-tenant-nav-link-active text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <GitBranch className={cn("h-4 w-4 shrink-0", current ? "text-[oklch(0.82_0.06_85)]" : "text-muted-foreground group-hover:text-foreground/80")} />
                  <span className="max-w-40 truncate">{b.name}</span>
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      b.status === "active" ? "bg-emerald-400" : b.status === "pending" ? "bg-amber-400" : "bg-rose-400",
                    )}
                    aria-hidden
                  />
                </Link>
              );
            })}
          </div>
        </nav>
      ) : null}

      <ApexTenantSectionNav value={tab} onValueChange={setTab} isMain={isMain} />

      <div key={tab} className="apex-tenant-tab-panel min-w-0 space-y-6">
        {tab === "reports" ? (
          <>
            <ApexTenantReporting tenant={tenant} payments={tenantPayments} invoices={invoices} staff={staffQ.data ?? []} staffAllowed={can("staff")} billingAllowed={can("apex")} />
            {tenant.status_reason && (isLocked || isSuspended) ? (
              <ApexInfoBanner icon={AlertTriangle}>
                <span className="font-medium text-foreground">Reason this gym is {tenant.status}:</span> {tenant.status_reason}
              </ApexInfoBanner>
            ) : null}
            <ApexTenantTabShell title="Recent activity" description="Latest audit entries for this gym" icon={CalendarClock} tone="violet">
              {!can("audit") ? (
                <p className="text-sm text-muted-foreground">You do not have access to the audit log.</p>
              ) : (auditQ.data ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">No activity recorded.</p>
              ) : (
                <ul className="divide-y divide-white/6 text-sm">
                  {(auditQ.data ?? []).map((a) => (
                    <li key={a.id} className="flex justify-between gap-3 py-2.5">
                      <span>
                        <span className="font-medium">{a.action}</span> <span className="text-muted-foreground">by {a.actor_name || "system"}</span>
                      </span>
                      <span className="text-xs text-muted-foreground">{fmtDate(a.created_at)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </ApexTenantTabShell>
          </>
        ) : null}

        {tab === "payments" ? (
          !can("apex") ? (
            <ApexEmptyState icon={Wallet} title="No billing access" description="You do not have access to billing." />
          ) : (
            <div className="space-y-6">
              <ApexTenantBillingActions
                tenant={tenant}
                invoices={invoices}
                payments={tenantPayments}
                busyId={payBusy}
                canDecide={can("apex", "edit")}
                onApprove={(id) => decidePayment(id, "approve")}
                onReject={(id, note) => decidePayment(id, "reject", note)}
                onOpenAccess={() => setTab("access")}
              />
              <ApexTenantPaymentsTable
                payments={tenantPayments}
                busyId={payBusy}
                canDecide={can("apex", "edit")}
                onApprove={(id) => decidePayment(id, "approve")}
                onReject={(id, note) => decidePayment(id, "reject", note)}
              />
            </div>
          )
        ) : null}

        {tab === "access" ? (
          <ApexTenantTabShell
            title="Access control"
            description="Lock, suspend or restore this gym — applies to all staff logins."
            icon={Shield}
            tone="rose"
            actions={<StatusBadge status={tenant.status} />}
          >
            <div className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-white/8 bg-white/3 p-4">
                  <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Current state</p>
                  <p className="mt-2 text-sm font-semibold capitalize text-foreground">{tenant.status}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {isActive ? "Gym can sign in normally." : isLocked ? "Locked: staff cannot sign in until it is unlocked or the fee is paid." : isSuspended ? "Suspended — activate to restore." : "Waiting for setup approval."}
                  </p>
                </div>
                <div className="space-y-2 rounded-xl border border-white/8 bg-white/3 p-4">
                  <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Recorded reason</p>
                  {tenant.status_reason ? <p className="text-sm text-muted-foreground">{tenant.status_reason}</p> : <p className="text-sm text-muted-foreground">No prior enforcement notes.</p>}
                </div>
              </div>
              {canEdit ? (
                <>
                  <div className="space-y-2">
                    <label className="text-sm font-medium" htmlFor="access-reason">
                      Reason
                    </label>
                    <Textarea
                      id="access-reason"
                      placeholder="Required for lock or suspend — shown in audit history"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      rows={4}
                      className="resize-none"
                    />
                    {(isActive || isLocked || isSuspended) && !reason.trim() ? (
                      <p className="flex items-center gap-1.5 text-xs text-[oklch(0.82_0.06_75)]">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Enter a reason before locking or suspending.
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {isActive || isLocked ? (
                      <Button size="sm" variant="outline" className="apex-row-action gap-1.5" disabled={busy || !reason.trim()} onClick={() => statusAction("suspend")}>
                        <Pause className="h-3.5 w-3.5" />
                        Suspend
                      </Button>
                    ) : null}
                    {isActive || isSuspended ? (
                      <Button size="sm" variant="destructive" className="apex-row-action gap-1.5" disabled={busy || !reason.trim()} onClick={() => statusAction("lock")}>
                        <Lock className="h-3.5 w-3.5" />
                        Lock gym
                      </Button>
                    ) : null}
                    {isLocked ? (
                      <Button size="sm" variant="success" className="apex-row-action gap-1.5" disabled={busy} onClick={() => statusAction("unlock")}>
                        <LockOpen className="h-3.5 w-3.5" />
                        Unlock
                      </Button>
                    ) : null}
                    {isSuspended || tenant.status === "pending" ? (
                      <Button size="sm" variant="success" className="apex-row-action gap-1.5" disabled={busy} onClick={() => statusAction("activate")}>
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Activate
                      </Button>
                    ) : null}
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">You can view this gym but not change its access.</p>
              )}
            </div>
          </ApexTenantTabShell>
        ) : null}

        {tab === "billing" ? (
          <ApexTenantBillingSettings
            key={`billing-${tenant.id}-${tenant.name}-${tenant.setup_fee}-${tenant.yearly_fee}-${tenant.free_trial_ends_at ?? ""}-${tenant.is_illustration}-${tenant.billing_hold}-${tenant.billing_notes ?? ""}`}
            tenant={tenant}
            rules={pricingQ.data ?? []}
            canEdit={canEdit}
            busy={busy}
            onSave={(values) => patch({ ...values }, "Billing settings saved.")}
          />
        ) : null}

        {tab === "modules" ? (
          <ApexTenantModulesEditor
            key={`modules-${tenant.id}-${tenant.modules.join(",")}-${tenant.setup_fee}-${tenant.yearly_fee}`}
            tenant={tenant}
            rules={pricingQ.data ?? []}
            busy={busy}
            canEdit={canEdit}
            onSave={(modules, fees) => patch({ modules, ...(fees ?? {}) }, fees ? "Modules and fees updated." : "Modules updated.")}
          />
        ) : null}

        {tab === "staff" ? (
          !can("staff") ? (
            <ApexEmptyState icon={Users} title="No access" description="You do not have access to user accounts." />
          ) : staffQ.loading && !staffQ.data ? (
            <ApexPageLoader label="Loading staff…" className="min-h-32" />
          ) : (
            <ApexTenantStaffTable users={staffQ.data ?? []} busyId={staffBusy} canEdit={can("staff", "edit")} onToggleLogin={toggleStaffLogin} />
          )
        ) : null}

        {tab === "staff" ? (
          <ApexTenantTabShell title="Roles" description="Roles this gym's manager has defined and the staff using them" icon={Shield} tone="slate">
            {!can("roles") ? (
              <p className="text-sm text-muted-foreground">You do not have access to roles.</p>
            ) : (rolesQ.data ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">No custom roles yet. Staff use the built-in roles.</p>
            ) : (
              <ul className="divide-y divide-white/6 text-sm">
                {(rolesQ.data ?? []).map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                    <span>
                      <span className="font-medium">{r.name}</span> <span className="text-muted-foreground">based on {r.base_role.replace(/_/g, " ")}</span>
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {r.granted.length} permissions · {(staffQ.data ?? []).filter((u) => u.custom_role_name === r.name).length} staff
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </ApexTenantTabShell>
        ) : null}

        {tab === "branches" ? (
          <ApexTenantTabShell
            title="Branches"
            description="Add, rename and manage every branch of this tenant"
            icon={GitBranch}
            tone="violet"
            actions={
              can("tenants", "create") ? (
                <Button size="sm" variant="apex" onClick={() => setBranchEdit({ name: "", tin: "", is_main: false, member_limit: String(tenant.member_limit), manager_username: "", manager_password: "" })}>
                  <Plus className="mr-1.5 h-4 w-4" /> Add branch
                </Button>
              ) : undefined
            }
          >
            <ul className="grid gap-4 md:grid-cols-2">
              {(siblings.length ? siblings : [tenant]).map((b, i) => (
                <li
                  key={b.id}
                  className={cn(
                    "group/branch relative overflow-hidden rounded-2xl border bg-white/3 transition-all duration-200 hover:-translate-y-0.5 hover:border-white/20 hover:bg-white/5 hover:shadow-[0_14px_32px_-16px_oklch(0_0_0/0.6)]",
                    b.id === tenant.id ? "border-primary/45 shadow-[0_0_0_1px_oklch(0.7_0.14_195/0.2)]" : "border-white/10",
                  )}
                >
                  <div
                    className={cn(
                      "h-1 w-full bg-linear-to-r",
                      b.status === "active"
                        ? "from-emerald-400/80 via-emerald-400/30 to-transparent"
                        : b.status === "pending"
                          ? "from-amber-400/80 via-amber-400/30 to-transparent"
                          : "from-rose-400/80 via-rose-400/30 to-transparent",
                    )}
                  />
                  <div className="space-y-4 p-5">
                    <div className="flex items-start gap-3.5">
                      <span
                        className={cn(
                          "flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border",
                          i === 0 ? "border-[oklch(0.68_0.05_85/0.3)] bg-[oklch(0.68_0.05_85/0.12)]" : "border-white/10 bg-white/5",
                        )}
                      >
                        {b.logo_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={b.logo_url} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <GitBranch className={cn("size-5", i === 0 ? "text-[oklch(0.88_0.06_85)]" : "text-muted-foreground")} />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-base font-semibold leading-tight tracking-tight">{b.name}</p>
                          {i === 0 ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-[oklch(0.68_0.05_85/0.35)] bg-[oklch(0.68_0.05_85/0.12)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[oklch(0.9_0.06_85)]">
                              <Star className="size-2.5 fill-current" /> Main
                            </span>
                          ) : null}
                          {b.id === tenant.id ? (
                            <span className="rounded-full border border-primary/40 bg-primary/12 px-2 py-0.5 text-[10px] font-semibold text-primary">Viewing</span>
                          ) : null}
                        </div>
                        <p className="mt-1 font-mono text-xs tracking-wide text-muted-foreground">TIN {b.tin}</p>
                      </div>
                      <StatusBadge status={b.status} />
                    </div>

                    {[b.city, b.address].filter(Boolean).length ? (
                      <p className="flex items-start gap-2 text-xs text-muted-foreground">
                        <MapPin className="mt-0.5 size-3.5 shrink-0" />
                        <span className="line-clamp-2">{[b.city, b.address].filter(Boolean).join(", ")}</span>
                      </p>
                    ) : null}

                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { label: "Members", value: `≤ ${b.member_limit}`, icon: Users },
                        { label: "Yearly fee", value: etb(b.yearly_fee), icon: Wallet },
                        { label: "Modules", value: String(b.modules.length), icon: Layers3 },
                      ].map((m) => (
                        <div key={m.label} className="rounded-xl border border-white/8 bg-black/15 px-2.5 py-2.5">
                          <p className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                            <m.icon className="size-3" /> {m.label}
                          </p>
                          <p className="mt-1 truncate text-sm font-semibold tabular-nums">{m.value}</p>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-t border-white/8 pt-4">
                      {b.id === tenant.id ? (
                        <span className="inline-flex h-9 flex-1 items-center justify-center rounded-lg bg-primary/10 text-xs font-semibold text-primary">You are viewing this branch</span>
                      ) : (
                        <Button asChild size="sm" variant="apex" className="flex-1">
                          <Link href={`/tenants/${b.tin}`}>
                            Open branch <ArrowUpRight className="ml-1.5 size-3.5" />
                          </Link>
                        </Button>
                      )}
                      {canEdit ? (
                        <>
                          <Button size="sm" variant="outline" onClick={() => setBranchEdit({ id: b.id, name: b.name, tin: b.tin, is_main: Boolean(b.is_main) || i === 0, member_limit: String(b.member_limit), manager_username: "", manager_password: "" })}>
                            <Pencil className="mr-1.5 size-3.5" /> Edit
                          </Button>
                          <Button size="icon-sm" variant="destructive" aria-label={`Delete ${b.name}`} onClick={() => setBranchDelete(b)}>
                            <Trash2 className="size-3.5" />
                          </Button>
                        </>
                      ) : null}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </ApexTenantTabShell>
        ) : null}

        {tab === "owner" ? (
          <ApexPortfolioOwnerPanel
            tenantId={tenant.id}
            gymName={gymName}
            owners={owners}
            canView={can("platform")}
            canEdit={can("platform", "edit")}
            onChanged={() => {
              ownersQ.reload();
              void refreshSummary(true);
            }}
          />
        ) : null}
      </div>

      {branchEdit ? <BranchDialog initial={branchEdit} onClose={() => setBranchEdit(null)} onSave={saveBranch} /> : null}

      <AlertDialog open={Boolean(branchDelete)} onOpenChange={(o) => !o && setBranchDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {branchDelete?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Only a branch with no staff, members or billing history can be deleted, and the main branch cannot be deleted while other branches exist. This can&apos;t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => branchDelete && void deleteBranch(branchDelete)}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
