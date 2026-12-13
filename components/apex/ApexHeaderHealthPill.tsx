import Link from "next/link";
import { Activity } from "lucide-react";
import type { DashboardSummary } from "@/lib/apex/dashboard-context";

/** Quick portfolio score from the summary counts: share of gyms in good standing. */
export function quickHealth(summary: DashboardSummary) {
  const total = summary.totalTenants;
  const score = total === 0 ? 100 : Math.max(0, Math.round(((summary.activeTenants) / total) * 100 - Math.min(summary.overdueInvoices * 3, 30)));
  const grade = score >= 90 ? "A" : score >= 75 ? "B" : score >= 60 ? "C" : "D";
  return { score, grade, label: grade === "A" ? "Excellent" : grade === "B" ? "Good" : grade === "C" ? "Needs attention" : "At risk" };
}

export function ApexHeaderHealthPill({ summary }: { summary: DashboardSummary }) {
  const health = quickHealth(summary);
  return (
    <Link
      href="/reports"
      className="apex-health-pill group hidden items-center gap-2 rounded-full border border-white/10 bg-white/4 px-3 py-1.5 transition-all hover:border-primary/30 hover:bg-primary/10 sm:flex"
      title={`Portfolio health: ${health.label}`}
    >
      <Activity className="h-3.5 w-3.5 text-primary" />
      <span className="text-[11px] font-semibold tabular-nums text-foreground">{health.score}%</span>
      <span className="text-[10px] font-bold text-primary">{health.grade}</span>
    </Link>
  );
}
