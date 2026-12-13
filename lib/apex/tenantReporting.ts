import { CHART_COLORS, type ChartSlice } from "@/lib/apex/analytics";
import { fmtDate, titleCase } from "@/lib/format";
import type { ApexPayment, Invoice, StaffUser, Tenant } from "@/lib/types";

/** One payment as it applies to a single tenant (a payment can cover several branches). */
export type TenantPayment = {
  id: number;
  kind: "setup" | "yearly";
  amount: number;
  reference: string;
  method: string;
  /** pending = submitted and waiting for Apex. */
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  paidBy: string;
  note: string;
};

export type TenantPaymentTrendPoint = { key: string; label: string; amount: number; count: number };

export type TenantReportingKpis = {
  collected: number;
  pending: number;
  rejected: number;
  paymentCount: number;
  activeStaff: number;
  disabledStaff: number;
  modulesCount: number;
  outstanding: number;
  overdueCount: number;
  yearlyFee: number;
  paidUntilLabel: string;
  healthScore: number;
  healthLabel: string;
};

/** Flatten the apex payments that include this tenant into one row per payment and kind. */
export function toTenantPayments(payments: ApexPayment[], tenantId: number): TenantPayment[] {
  const rows: TenantPayment[] = [];
  for (const p of payments) {
    // By id: two gyms can have branches with the same name.
    const mine = p.lines.filter((l) => l.tenant === tenantId);
    if (mine.length === 0) continue;
    for (const kind of ["setup", "yearly"] as const) {
      const lines = mine.filter((l) => l.kind === kind);
      if (lines.length === 0) continue;
      rows.push({
        id: p.id,
        kind,
        amount: lines.reduce((s, l) => s + Number(l.amount), 0),
        reference: p.reference,
        method: p.method,
        status: p.status === "submitted" ? "pending" : p.status,
        createdAt: p.created_at,
        paidBy: p.paid_by_name ?? "",
        note: p.decision_note,
      });
    }
  }
  return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function monthKey(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "unknown";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(key: string) {
  const [y, m] = key.split("-");
  if (!y || !m) return key;
  return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString(undefined, { month: "short", year: "2-digit" });
}

export function buildTenantReportingKpis(
  tenant: Tenant,
  payments: TenantPayment[],
  invoices: Invoice[],
  staff: StaffUser[],
): TenantReportingKpis {
  let collected = 0;
  let pending = 0;
  let rejected = 0;
  for (const p of payments) {
    if (p.status === "approved") collected += p.amount;
    else if (p.status === "pending") pending += p.amount;
    else rejected += p.amount;
  }

  const unpaid = invoices.filter((i) => i.status === "due" || i.status === "overdue" || i.status === "submitted");
  const overdueCount = invoices.filter((i) => i.status === "overdue").length;
  const outstanding = invoices.filter((i) => i.status === "due" || i.status === "overdue").reduce((s, i) => s + Number(i.amount), 0);
  const activeStaff = staff.filter((u) => u.is_active).length;
  const disabledStaff = staff.filter((u) => !u.is_active).length;

  let healthScore = 80;
  if (tenant.status === "active") healthScore += 12;
  else if (tenant.status === "pending") healthScore -= 12;
  else if (tenant.status === "suspended") healthScore -= 30;
  else if (tenant.status === "locked") healthScore -= 45;
  healthScore -= Math.min(24, overdueCount * 12);
  if (unpaid.length > overdueCount) healthScore -= 4;
  if (disabledStaff > 0) healthScore -= Math.min(12, disabledStaff * 4);
  healthScore = Math.max(5, Math.min(100, healthScore));

  const healthLabel = healthScore >= 85 ? "Healthy" : healthScore >= 65 ? "Stable" : healthScore >= 45 ? "Needs attention" : "At risk";

  // The latest paid yearly invoice tells how far the gym is covered.
  const paidUntil = invoices
    .filter((i) => i.kind === "yearly" && i.status === "paid" && i.period_end)
    .map((i) => i.period_end as string)
    .sort()
    .pop();

  return {
    collected,
    pending,
    rejected,
    paymentCount: payments.length,
    activeStaff,
    disabledStaff,
    modulesCount: tenant.modules.length,
    outstanding,
    overdueCount,
    yearlyFee: Number(tenant.yearly_fee) || 0,
    paidUntilLabel: paidUntil ? fmtDate(paidUntil) : "Not set",
    healthScore,
    healthLabel,
  };
}

export function aggregateTenantPaymentTrend(payments: TenantPayment[]): TenantPaymentTrendPoint[] {
  const map = new Map<string, { amount: number; count: number }>();
  for (const p of payments) {
    const key = monthKey(p.createdAt);
    if (key === "unknown") continue;
    const prev = map.get(key) ?? { amount: 0, count: 0 };
    prev.amount += p.amount;
    prev.count += 1;
    map.set(key, prev);
  }
  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-8)
    .map(([key, v]) => ({ key, label: monthLabel(key), amount: Math.round(v.amount), count: v.count }));
}

export function aggregateTenantPaymentStatus(payments: TenantPayment[]): ChartSlice[] {
  const count = (s: TenantPayment["status"]) => payments.filter((p) => p.status === s).length;
  return [
    { key: "approved", label: "Approved", value: count("approved"), color: CHART_COLORS.emerald },
    { key: "pending", label: "Pending", value: count("pending"), color: CHART_COLORS.amber },
    { key: "rejected", label: "Rejected", value: count("rejected"), color: CHART_COLORS.danger },
  ].filter((s) => s.value > 0);
}

export function aggregateTenantPaymentKinds(payments: TenantPayment[]): ChartSlice[] {
  const colors = { setup: CHART_COLORS.gold, yearly: CHART_COLORS.violet };
  return (["setup", "yearly"] as const)
    .map((kind) => ({ key: kind, label: titleCase(kind), value: payments.filter((p) => p.kind === kind).length, color: colors[kind] }))
    .filter((s) => s.value > 0);
}

export function aggregateTenantStaffRoles(staff: StaffUser[]): ChartSlice[] {
  const map = new Map<string, number>();
  for (const u of staff) {
    const role = (u.custom_role_name || titleCase(u.role) || "Unassigned").trim();
    map.set(role, (map.get(role) ?? 0) + 1);
  }
  const palette = [CHART_COLORS.teal, CHART_COLORS.gold, CHART_COLORS.violet, CHART_COLORS.emerald, CHART_COLORS.sky, CHART_COLORS.amber, CHART_COLORS.slate];
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([label, value], i) => ({ key: label, label, value, color: palette[i % palette.length] }));
}

/** Real counts for the "snapshot" bars (gym has no live ops feed like hotcol's orders). */
export function aggregateTenantSnapshotBars(
  kpis: TenantReportingKpis,
  payments: TenantPayment[],
  invoices: Invoice[],
): { label: string; value: number; color: string }[] {
  return [
    { label: "Active staff", value: kpis.activeStaff, color: CHART_COLORS.teal },
    { label: "Disabled", value: kpis.disabledStaff, color: CHART_COLORS.danger },
    { label: "Modules", value: kpis.modulesCount, color: CHART_COLORS.violet },
    { label: "Invoices", value: invoices.length, color: CHART_COLORS.sky },
    { label: "Overdue", value: kpis.overdueCount, color: CHART_COLORS.amber },
    { label: "Pending pay", value: payments.filter((p) => p.status === "pending").length, color: CHART_COLORS.gold },
  ];
}
