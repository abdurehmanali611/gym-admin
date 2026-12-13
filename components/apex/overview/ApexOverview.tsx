"use client";

import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Building2,
  CircleDollarSign,
  Clock,
  CreditCard,
  LifeBuoy,
  Lock,
  MessageSquareText,
  PauseCircle,
  Tags,
  UserPlus,
  Users,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { etb } from "@/lib/format";
import { useAuth } from "@/lib/auth";
import type { DashboardSummary } from "@/lib/apex/dashboard-context";
import { APEX_STAT_STYLES, type ApexStatKey } from "@/lib/apex/apexPalette";
import { quickHealth } from "@/components/apex/ApexHeaderHealthPill";

/* ---------- Quick action pills ---------- */

const ACTIONS = [
  { id: "setup", href: "/payments/setup", label: "Setup payments", icon: UserPlus, count: "pendingSetupPayments", tone: "gold", needs: "apex" },
  { id: "payments", href: "/payments/yearly", label: "Yearly payments", icon: CreditCard, count: "pendingYearlyPayments", tone: "violet", needs: "apex" },
  { id: "signups", href: "/leads", label: "New signups", icon: UserPlus, count: "newSignups", tone: "teal", needs: "branches" },
  { id: "support", href: "/support", label: "Support chat", icon: LifeBuoy, count: "unreadSupport", tone: "teal", needs: "support" },
  { id: "reports", href: "/reports", label: "Analytics", icon: BarChart3, tone: "teal", needs: "reports" },
  { id: "tenants", href: "/tenants", label: "All tenants", icon: Building2, tone: "neutral", needs: "tenants" },
  { id: "users", href: "/users", label: "Tenant users", icon: Users, tone: "neutral", needs: "staff" },
  { id: "pricing", href: "/pricing", label: "Pricing catalog", icon: Tags, tone: "neutral", needs: "tenants" },
] as const;

const TONE_CLASS: Record<string, string> = {
  gold: "apex-quick-pill-gold",
  teal: "apex-quick-pill-teal",
  violet: "apex-quick-pill-violet",
  neutral: "apex-quick-pill-neutral",
};

export function ApexDashboardQuickActions({ summary }: { summary: DashboardSummary }) {
  const { can } = useAuth();
  return (
    <div className="apex-quick-actions-scroll -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
      {ACTIONS.filter((a) => can(a.needs)).map((action) => {
        const Icon = action.icon;
        const count = "count" in action ? summary[action.count] : 0;
        return (
          <Link
            key={action.id}
            href={action.href}
            className={cn("apex-quick-pill group shrink-0", TONE_CLASS[action.tone], count > 0 && "apex-quick-pill-attention")}
          >
            <Icon className="h-3.5 w-3.5 shrink-0 opacity-80 transition-transform group-hover:scale-110" />
            <span>{action.label}</span>
            {count > 0 ? (
              <span className="rounded-full bg-linear-to-r from-primary to-[oklch(0.72_0.08_85)] px-1.5 py-px text-[10px] font-bold tabular-nums text-[oklch(0.12_0.02_265)]">
                {count > 99 ? "99+" : count}
              </span>
            ) : null}
          </Link>
        );
      })}
    </div>
  );
}

/* ---------- Portfolio health ---------- */

const GRADE_COLORS: Record<string, { ring: string; text: string; bar: string }> = {
  A: { ring: "ring-[oklch(0.55_0.12_155/0.45)]", text: "text-[oklch(0.92_0.04_155)]", bar: "bg-[oklch(0.55_0.12_155)]" },
  B: { ring: "ring-[oklch(0.55_0.1_195/0.4)]", text: "text-[oklch(0.92_0.04_195)]", bar: "bg-[oklch(0.55_0.1_195)]" },
  C: { ring: "ring-[oklch(0.65_0.1_75/0.4)]", text: "text-[oklch(0.92_0.05_75)]", bar: "bg-[oklch(0.65_0.1_75)]" },
  D: { ring: "ring-[oklch(0.58_0.12_25/0.35)]", text: "text-[oklch(0.92_0.04_25)]", bar: "bg-[oklch(0.58_0.12_25)]" },
};

export function ApexPortfolioHealth({ summary }: { summary: DashboardSummary }) {
  const health = quickHealth(summary);
  const colors = GRADE_COLORS[health.grade] ?? GRADE_COLORS.C;
  return (
    <Card className="apex-panel-surface apex-health-card relative overflow-hidden border-2">
      <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-primary/8 blur-2xl" />
      <CardContent className="relative flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-5">
          <div
            className={cn(
              "flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-2xl ring-2",
              colors.ring,
              "bg-linear-to-br from-white/8 to-white/2",
            )}
          >
            <span className={cn("text-3xl font-black", colors.text)}>{health.grade}</span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{health.score}%</span>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">Portfolio health</p>
            <p className="mt-1 text-2xl font-bold tracking-tight text-foreground">{health.label}</p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              Based on account status and overdue invoices across {summary.totalTenants} gym{summary.totalTenants === 1 ? "" : "s"}.
            </p>
          </div>
        </div>
        <div className="w-full space-y-2 sm:max-w-xs">
          <div className="flex justify-between text-xs">
            <span className="text-muted-foreground">Health score</span>
            <span className="font-bold tabular-nums text-foreground">{health.score}/100</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/8">
            <div className={cn("h-full rounded-full transition-all duration-700 ease-out", colors.bar)} style={{ width: `${health.score}%` }} />
          </div>
          <Link href="/reports" className="group mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline">
            View full analytics
            <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

export function ApexTotalTenantsBanner({ total }: { total: number }) {
  return (
    <Card className="apex-hero-banner apex-panel-surface relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 apex-hero-shimmer opacity-40" aria-hidden />
      <div className="h-1 bg-linear-to-r from-primary via-[oklch(0.72_0.08_85)] to-[oklch(0.68_0.12_300)]" />
      <CardContent className="relative flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div className="space-y-2">
          <p className="inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-primary">
            Live portfolio
          </p>
          <p className="text-5xl font-bold tabular-nums tracking-tight text-foreground sm:text-6xl">{total}</p>
          <p className="text-sm text-muted-foreground">Gyms on AuraFit</p>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-pretty text-muted-foreground">
          Every gym branch in one operations console — payments, onboarding, billing and gym chat without switching tools.
        </p>
      </CardContent>
    </Card>
  );
}

/* ---------- Action queue stat grid ---------- */

type Stat = {
  key: string;
  style: ApexStatKey;
  title: string;
  href?: string;
  icon: typeof UserPlus;
  value: (s: DashboardSummary) => number;
};

const STATS: Stat[] = [
  { key: "setup", style: "pendingSetupPayments", title: "Setup payments", href: "/payments/setup", icon: UserPlus, value: (s) => s.pendingSetupPayments },
  { key: "yearly", style: "pendingYearlyPayments", title: "Yearly payments", href: "/payments/yearly", icon: CreditCard, value: (s) => s.pendingYearlyPayments },
  { key: "leads", style: "setupPendingTenants", title: "New signups", href: "/leads", icon: UserPlus, value: (s) => s.newSignups },
  { key: "chat", style: "unreadFeedback", title: "Unread chats", href: "/support", icon: MessageSquareText, value: (s) => s.unreadSupport },
  { key: "pending", style: "pendingSetupPayments", title: "Pending tenants", href: "/tenants", icon: Users, value: (s) => s.pendingTenants },
  { key: "overdue", style: "bannedTenants", title: "Overdue invoices", href: "/payments/yearly", icon: Clock, value: (s) => s.overdueInvoices },
  { key: "susp", style: "suspendedTenants", title: "Suspended", icon: AlertTriangle, value: (s) => s.suspendedTenants },
  { key: "lock", style: "bannedTenants", title: "Locked", icon: Lock, value: (s) => s.lockedTenants },
];

export function ApexStatGrid({ summary }: { summary: DashboardSummary }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {STATS.map((stat, index) => {
        const value = stat.value(summary);
        const Icon = stat.icon;
        const styles = APEX_STAT_STYLES[stat.style];
        const needsAttention = value > 0 && Boolean(stat.href);
        const inner = (
          <Card
            className={cn(
              "apex-stat-card apex-stat-stagger apex-panel-surface overflow-hidden border-2 p-0",
              styles.accent,
              stat.href && "apex-stat-card-interactive cursor-pointer",
              needsAttention && "apex-stat-card-attention",
              styles.card,
            )}
            style={{ animationDelay: `${index * 45}ms` }}
          >
            <div className={cn("h-1 w-full", styles.topBar)} />
            <CardContent className="flex items-start justify-between gap-3 p-5">
              <div className="flex min-w-0 items-start gap-4">
                <div className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-xl", styles.icon)}>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-muted-foreground">{stat.title}</p>
                  <p className={cn("mt-0.5 text-3xl font-bold tabular-nums tracking-tight", styles.value)}>{value}</p>
                  {needsAttention ? <p className="mt-2 text-xs font-semibold text-primary">Needs review →</p> : null}
                </div>
              </div>
              {stat.href ? (
                <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground/60 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              ) : null}
            </CardContent>
          </Card>
        );
        return stat.href ? (
          <Link
            key={stat.key}
            href={stat.href}
            className="group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[oklch(0.62_0.05_85/0.5)]"
          >
            {inner}
          </Link>
        ) : (
          <div key={stat.key}>{inner}</div>
        );
      })}
    </div>
  );
}

/* ---------- Platform monitoring (revenue + overdue) ---------- */

export function ApexMonitoringStats({ summary }: { summary: DashboardSummary }) {
  const items = [
    { label: "Revenue this year", value: summary.revenue ? etb(summary.revenue.total) : "ETB 0.00", hint: summary.revenue ? `${summary.revenue.year} approved payments` : "", icon: CircleDollarSign, tile: "bg-[oklch(0.3_0.04_85)] text-[oklch(0.88_0.08_85)] ring-1 ring-[oklch(0.65_0.08_85/0.35)]" },
    { label: "Yearly fees", value: summary.revenue ? etb(summary.revenue.yearly_fees) : "ETB 0.00", hint: "Collected", icon: CreditCard, tile: "bg-[oklch(0.28_0.04_160)] text-primary ring-1 ring-primary/35" },
    { label: "Setup fees", value: summary.revenue ? etb(summary.revenue.setup_fees) : "ETB 0.00", hint: "Collected", icon: UserPlus, tile: "bg-[oklch(0.28_0.05_300)] text-[oklch(0.82_0.1_300)] ring-1 ring-[oklch(0.6_0.1_300/0.3)]" },
    { label: "Overdue amount", value: etb(summary.overdueAmount), hint: `${summary.overdueInvoices} invoice${summary.overdueInvoices === 1 ? "" : "s"}`, icon: PauseCircle, tile: "bg-[oklch(0.28_0.06_25)] text-[oklch(0.78_0.14_25)] ring-1 ring-[oklch(0.6_0.14_25/0.35)]" },
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((it) => {
        const Icon = it.icon;
        return (
          <Card key={it.label} className="apex-panel-surface border-2">
            <CardContent className="flex items-center gap-4 p-5">
              <div className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl", it.tile)}>
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground">{it.label}</p>
                <p className="truncate text-xl font-bold tabular-nums tracking-tight">{it.value}</p>
                {it.hint ? <p className="text-[11px] text-muted-foreground">{it.hint}</p> : null}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

/* ---------- Portfolio mix card (status split) ---------- */

export function ApexStatusBreakdown({ summary }: { summary: DashboardSummary }) {
  const rows = [
    { label: "Active", value: summary.activeTenants, bar: "bg-[oklch(0.62_0.14_155)]" },
    { label: "Pending", value: summary.pendingTenants, bar: "bg-[oklch(0.72_0.08_85)]" },
    { label: "Suspended", value: summary.suspendedTenants, bar: "bg-[oklch(0.78_0.14_75)]" },
    { label: "Locked", value: summary.lockedTenants, bar: "bg-[oklch(0.65_0.18_25)]" },
  ];
  const total = Math.max(summary.totalTenants, 1);
  return (
    <Card className="apex-panel-surface apex-chart-card border-2">
      <CardHeader className="border-b border-white/6 pb-4">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[oklch(0.3_0.04_195)] text-[oklch(0.88_0.04_195)] ring-1 ring-[oklch(0.55_0.1_195/0.3)]">
            <Activity className="h-4 w-4" />
          </span>
          Account status
        </CardTitle>
        <CardDescription className="text-[13px]">Gym accounts by status</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 pt-5">
        {rows.map((r) => (
          <div key={r.label} className="space-y-1.5">
            <div className="flex justify-between text-sm">
              <span>{r.label}</span>
              <span className="font-semibold tabular-nums">{r.value}</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/8">
              <div className={cn("h-full rounded-full", r.bar)} style={{ width: `${(r.value / total) * 100}%` }} />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
