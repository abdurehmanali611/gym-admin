"use client";

import Link from "next/link";
import { BarChart3, Building2, CheckCircle2, CreditCard, LayoutDashboard, LifeBuoy, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiAll } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Tenant } from "@/lib/types";
import { useLoad } from "@/lib/use-load";
import { useApexDashboard } from "@/lib/apex/dashboard-context";
import { ApexPageLoader } from "@/components/apex/ApexPageLoader";
import { ApexPageHeader } from "@/components/apex/layout/ApexPageHeader";
import { ApexSectionHeader } from "@/components/apex/layout/ApexFilterTabs";
import { ApexErrorAlert } from "@/components/apex/layout/ApexErrorAlert";
import { ApexEmptyState } from "@/components/apex/layout/ApexEmptyState";
import { ApexDonutChart } from "@/components/apex/charts/ApexDonutChart";
import { CHART_COLORS, type ChartSlice } from "@/lib/apex/analytics";
import {
  ApexDashboardQuickActions,
  ApexMonitoringStats,
  ApexPortfolioHealth,
  ApexStatGrid,
  ApexStatusBreakdown,
  ApexTotalTenantsBanner,
} from "@/components/apex/overview/ApexOverview";
import { StatCard } from "@/components/console/common";

export default function DashboardHomePage() {
  const { user, can } = useAuth();
  const { summary, loading, error } = useApexDashboard();
  const isPlatform = can("platform");
  const firstName = (user?.name || user?.username || "there").split(/\s+/)[0];

  // Sales agents see their own tenants and leads instead of platform numbers.
  const agentTenants = useLoad(
    () => (!isPlatform && can("tenants") ? apiAll<Tenant>("/apex/tenants/") : Promise.resolve([] as Tenant[])),
    [isPlatform, can],
  );


  if (!isPlatform) {
    const mine = agentTenants.data ?? [];
    return (
      <div className="space-y-10">
        <ApexPageHeader title={`Welcome back, ${firstName}`} description="Your referred gyms and sign-ups at a glance." />
        {agentTenants.error ? <ApexErrorAlert message={agentTenants.error} /> : null}
        {can("tenants") ? (
          <section className="space-y-5">
            <ApexSectionHeader title="Your gyms" description="Gyms you brought onto the platform." />
            <div className="grid gap-4 sm:grid-cols-3">
              <Link href="/tenants">
                <StatCard label="Referred gyms" value={agentTenants.loading && !agentTenants.data ? "-" : mine.length} icon={Building2} accent="violet" />
              </Link>
              <StatCard label="Active" value={mine.filter((t) => t.status === "active").length} icon={CheckCircle2} accent="teal" />
              <StatCard label="Pending" value={mine.filter((t) => t.status === "pending").length} icon={Users} accent="amber" />
            </div>
          </section>
        ) : null}
        {!can("tenants") ? (
          <ApexEmptyState icon={LayoutDashboard} title="Nothing assigned yet" description="Your account has no console sections assigned yet." />
        ) : null}
      </div>
    );
  }

  if (loading && !summary) return <ApexPageLoader label="Loading overview…" />;

  if (error && !summary) {
    return (
      <div className="space-y-6">
        <ApexPageHeader title="Overview" description="Platform snapshot and action queues" />
        <ApexErrorAlert message={error} />
      </div>
    );
  }

  if (!summary) {
    return (
      <ApexEmptyState icon={LayoutDashboard} title="No overview data" description="Refresh the page or check your connection to the Apex API." />
    );
  }

  const pendingTotal = summary.pendingPayments + summary.pendingBranchRequests + summary.unreadSupport;
  const statusChart: ChartSlice[] = [
    { key: "active", label: "Active", value: summary.activeTenants, color: CHART_COLORS.emerald },
    { key: "pending", label: "Pending", value: summary.pendingTenants, color: CHART_COLORS.gold },
    { key: "suspended", label: "Suspended", value: summary.suspendedTenants, color: CHART_COLORS.amber },
    { key: "locked", label: "Locked", value: summary.lockedTenants, color: CHART_COLORS.danger },
  ].filter((s) => s.value > 0);

  return (
    <div className="space-y-10">
      <ApexPageHeader
        title={`Welcome back, ${firstName}`}
        description={
          pendingTotal > 0
            ? `${pendingTotal} item${pendingTotal === 1 ? "" : "s"} across your queues need attention today.`
            : `${summary.totalTenants} gyms on AuraFit — all queues are clear.`
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm" className="cursor-pointer">
              <Link href="/tenants">
                <Building2 className="mr-2 h-4 w-4" />
                All tenants
              </Link>
            </Button>
            <Button asChild size="sm" variant="apex">
              <Link href="/reports">
                <BarChart3 className="mr-2 h-4 w-4" />
                Analytics
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="cursor-pointer">
              <Link href="/support">
                <LifeBuoy className="mr-2 h-4 w-4" />
                Gym chat
              </Link>
            </Button>
          </div>
        }
      />

      <ApexDashboardQuickActions summary={summary} />

      {summary.totalTenants > 0 ? <ApexPortfolioHealth summary={summary} /> : <ApexTotalTenantsBanner total={summary.totalTenants} />}

      <section className="space-y-5">
        <ApexSectionHeader
          title="Action queues"
          description="Click a card to open the matching workflow."
          action={
            summary.pendingPayments > 0 ? (
              <Button asChild variant="ghost" size="sm" className="hidden text-muted-foreground sm:inline-flex">
                <Link href="/payments/yearly">
                  <CreditCard className="mr-2 h-4 w-4" />
                  Payments
                </Link>
              </Button>
            ) : undefined
          }
        />
        <ApexStatGrid summary={summary} />
      </section>

      <section className="space-y-5">
        <ApexSectionHeader title="Platform monitoring" description="Revenue collected and overdue billing across the portfolio." />
        <ApexMonitoringStats summary={summary} />
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        {statusChart.length > 0 ? (
          <ApexDonutChart
            title="Account mix"
            description="Live breakdown across your portfolio"
            data={statusChart}
            centerValue={summary.totalTenants}
            centerLabel="Gyms"
          />
        ) : null}
        <ApexStatusBreakdown summary={summary} />
      </section>
    </div>
  );
}
