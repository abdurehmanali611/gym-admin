"use client";

import { useState } from "react";
import Link from "next/link";
import { BarChart3, Banknote, Download, RefreshCw, TrendingUp, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api, apiAll } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { AuditRow, Invoice, Page, SupportThread, Tenant } from "@/lib/types";
import { useLoad } from "@/lib/use-load";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { useApexDashboard } from "@/lib/apex/dashboard-context";
import { ApexPageLoader } from "@/components/apex/ApexPageLoader";
import { ApexPageHeader } from "@/components/apex/layout/ApexPageHeader";
import { ApexSectionHeader } from "@/components/apex/layout/ApexFilterTabs";
import { ApexErrorAlert } from "@/components/apex/layout/ApexErrorAlert";
import { ApexPortfolioHealth } from "@/components/apex/overview/ApexOverview";
import { ApexDonutChart } from "@/components/apex/charts/ApexDonutChart";
import { ApexTenantGrowthChart, ApexActivityBarChart } from "@/components/apex/charts/ApexAreaBarCharts";
import { ApexIssuesPanel } from "@/components/apex/reports/ApexIssuesPanel";
import {
  CHART_COLORS,
  aggregateAuditActivity,
  aggregateTenantGrowth,
  formatETB,
  type ChartSlice,
  type IssueCategory,
} from "@/lib/apex/analytics";

const REVENUE = [
  { key: "collected", label: "Collected this year", sub: "Approved payments", icon: TrendingUp, accent: "apex-stat-accent-teal", bar: "apex-stat-topbar-teal", tile: "bg-[oklch(0.28_0.05_195)] text-[oklch(0.9_0.04_195)] ring-1 ring-[oklch(0.62_0.12_195/0.4)]", value: "text-[oklch(0.92_0.04_195)]" },
  { key: "recurring", label: "Yearly recurring", sub: "Active gyms' yearly fees", icon: Banknote, accent: "apex-stat-accent-violet", bar: "apex-stat-topbar-violet", tile: "bg-[oklch(0.28_0.05_300)] text-[oklch(0.9_0.04_300)] ring-1 ring-[oklch(0.62_0.1_300/0.38)]", value: "text-[oklch(0.92_0.03_300)]" },
  { key: "pipeline", label: "Setup pipeline", sub: "Pending onboarding fees", icon: Wallet, accent: "apex-stat-accent-gold", bar: "apex-stat-topbar-gold", tile: "bg-[oklch(0.32_0.06_85)] text-[oklch(0.92_0.04_85)] ring-1 ring-[oklch(0.72_0.08_85/0.4)]", value: "text-[oklch(0.94_0.04_85)]" },
] as const;

export default function ReportsPage() {
  const { can } = useAuth();
  const { summary, loading: summaryLoading, refresh } = useApexDashboard();
  const platform = can("platform");

  const data = useLoad(async () => {
    const [tenants, invoices, logs, threads] = await Promise.all([
      can("tenants") ? apiAll<Tenant>("/apex/tenants/") : Promise.resolve([] as Tenant[]),
      can("apex") ? apiAll<Invoice>("/apex/invoices/") : Promise.resolve([] as Invoice[]),
      can("audit") ? api<Page<AuditRow>>("/audit/").then((r) => r.results) : Promise.resolve([] as AuditRow[]),
      can("support") ? apiAll<SupportThread>("/support/threads/") : Promise.resolve([] as SupportThread[]),
    ]);
    return { tenants, invoices, logs, threads };
  }, [can]);
  const [refreshing, setRefreshing] = useState(false);

  if ((data.loading || summaryLoading) && !data.data) return <ApexPageLoader label="Building analytics…" />;

  const d = data.data ?? { tenants: [], invoices: [], logs: [], threads: [] };
  const sumInv = (f: (i: Invoice) => boolean) => d.invoices.filter(f).reduce((s, i) => s + Number(i.amount), 0);
  const statusSlices: ChartSlice[] = [
    { key: "active", label: "Active", value: d.tenants.filter((t) => t.status === "active").length, color: CHART_COLORS.emerald },
    { key: "pending", label: "Pending", value: d.tenants.filter((t) => t.status === "pending").length, color: CHART_COLORS.gold },
    { key: "suspended", label: "Suspended", value: d.tenants.filter((t) => t.status === "suspended").length, color: CHART_COLORS.amber },
    { key: "locked", label: "Locked", value: d.tenants.filter((t) => t.status === "locked").length, color: CHART_COLORS.danger },
  ].filter((s) => s.value > 0);
  const billingSlices: ChartSlice[] = [
    { key: "paid", label: "Paid", value: d.invoices.filter((i) => i.status === "paid").length, color: CHART_COLORS.emerald },
    { key: "submitted", label: "Waiting approval", value: d.invoices.filter((i) => i.status === "submitted").length, color: CHART_COLORS.teal },
    { key: "due", label: "Due", value: d.invoices.filter((i) => i.status === "due").length, color: CHART_COLORS.gold },
    { key: "overdue", label: "Overdue", value: d.invoices.filter((i) => i.status === "overdue").length, color: CHART_COLORS.danger },
  ].filter((s) => s.value > 0);
  const revenue = {
    collected: summary?.revenue ? Number(summary.revenue.total) : sumInv((i) => i.status === "paid"),
    recurring: d.tenants.filter((t) => t.status === "active").reduce((s, t) => s + Number(t.yearly_fee), 0),
    pipeline: d.tenants.filter((t) => t.status === "pending").reduce((s, t) => s + Number(t.setup_fee), 0),
  };
  const issues: IssueCategory[] = (
    [
      { key: "pay", label: "Payments waiting", count: summary?.pendingPayments ?? 0, severity: "warning", href: "/payments/yearly", description: "Submitted payments to approve or reject" },
      { key: "overdue", label: "Overdue invoices", count: summary?.overdueInvoices ?? 0, severity: "critical", href: "/payments/yearly", description: summary ? `${formatETB(Number(summary.overdueAmount))} outstanding` : "" },
      { key: "req", label: "Branch requests", count: summary?.pendingBranchRequests ?? 0, severity: "warning", href: "/leads", description: "New branches waiting for a decision" },
      { key: "chat", label: "Unread chats", count: summary?.unreadSupport ?? 0, severity: "info", href: "/support", description: "Support conversations with unread messages" },
      { key: "locked", label: "Locked or suspended gyms", count: (summary?.lockedTenants ?? 0) + (summary?.suspendedTenants ?? 0), severity: "critical", href: "/tenants?status=locked", description: "Accounts restricted from signing in" },
    ] as IssueCategory[]
  ).filter((i) => i.count > 0);
  const threadsOpen = d.threads.filter((t) => t.status === "open").length;
  const threadsUnread = d.threads.filter((t) => (typeof t.unread === "number" ? t.unread > 0 : Boolean(t.unread))).length;

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refresh(true);
      data.reload();
    } finally {
      setRefreshing(false);
    }
  };

  const exportSummary = () => {
    const report = { generatedAt: new Date().toISOString(), summary, revenue, tenantStatus: statusSlices, billing: billingSlices, issues, tenantCount: d.tenants.length };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `aurafit-analytics-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-10">
      <ApexPageHeader
        title="Analytics & reports"
        description="Visual intelligence across gyms, billing, issues, and portfolio growth"
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="cursor-pointer" onClick={() => void onRefresh()} disabled={refreshing}>
              <RefreshCw className={`mr-2 h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <Button variant="apex" size="sm" className="cursor-pointer" onClick={exportSummary}>
              <Download className="mr-2 h-4 w-4" />
              Export report
            </Button>
          </div>
        }
      />

      {data.error ? <ApexErrorAlert message={data.error} /> : null}

      {platform && summary ? <ApexPortfolioHealth summary={summary} /> : null}

      {platform ? (
        <>
          <section className="space-y-5">
            <ApexSectionHeader title="Revenue snapshot" description="Collected and expected revenue from current gym fees (ETB)." />
            <div className="grid gap-4 sm:grid-cols-3">
              {REVENUE.map((m, i) => {
                const Icon = m.icon;
                return (
                  <Card key={m.key} className={cn("apex-stat-card apex-stat-stagger apex-panel-surface overflow-hidden border-2 p-0", m.accent)} style={{ animationDelay: `${i * 50}ms` }}>
                    <div className={cn("h-1 w-full", m.bar)} />
                    <CardContent className="flex items-start gap-4 p-5">
                      <div className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-xl", m.tile)}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-muted-foreground">{m.label}</p>
                        <p className={cn("mt-0.5 text-2xl font-bold tabular-nums tracking-tight", m.value)}>{formatETB(revenue[m.key])}</p>
                        <p className="mt-1 text-xs text-muted-foreground">{m.sub}</p>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </section>

          <section className="grid gap-6 xl:grid-cols-2">
            <ApexDonutChart title="Account status" description="Active, pending, suspended and locked gyms" data={statusSlices} centerValue={d.tenants.length} centerLabel="Gyms" />
            <ApexDonutChart title="Billing health" description="Invoices by payment status" data={billingSlices} centerValue={d.invoices.length} centerLabel="Invoices" />
          </section>

          <section className="grid gap-6 xl:grid-cols-2">
            <ApexTenantGrowthChart data={aggregateTenantGrowth(d.tenants)} />
            <ApexActivityBarChart title="Admin activity (14 days)" description="Apex team actions logged in the audit trail" data={aggregateAuditActivity(d.logs)} />
          </section>

          <section className="grid gap-6 xl:grid-cols-2">
            <ApexIssuesPanel issues={issues} />
          </section>

          <section className="grid gap-6 xl:grid-cols-2">
            <div className="apex-panel-surface rounded-xl border-2 p-5">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-primary" />
                <p className="text-sm font-semibold text-foreground">Support chat summary</p>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-3">
                {[
                  { n: threadsOpen, l: "Open threads" },
                  { n: threadsUnread, l: "Unread" },
                  { n: d.threads.length - threadsOpen, l: "Closed" },
                ].map((x) => (
                  <div key={x.l} className="rounded-lg bg-white/4 p-3 text-center ring-1 ring-white/8">
                    <p className="text-2xl font-bold tabular-nums text-foreground">{x.n}</p>
                    <p className="text-[11px] text-muted-foreground">{x.l}</p>
                  </div>
                ))}
              </div>
              <Button asChild variant="ghost" size="sm" className="mt-4 w-full">
                <Link href="/support">Open support chat →</Link>
              </Button>
            </div>
          </section>
        </>
      ) : null}
    </div>
  );
}
