// Chart helper types and palette (same shapes the hotcol Apex console uses).
export type ChartSlice = {
  key: string;
  label: string;
  value: number;
  color: string;
};

export type MonthlyGrowthPoint = {
  month: string;
  label: string;
  count: number;
  cumulative: number;
};

export const CHART_COLORS = {
  teal: "oklch(0.62 0.12 195)",
  gold: "oklch(0.72 0.08 85)",
  violet: "oklch(0.62 0.1 300)",
  emerald: "oklch(0.62 0.14 155)",
  amber: "oklch(0.72 0.12 75)",
  danger: "oklch(0.65 0.18 25)",
  sky: "oklch(0.65 0.12 230)",
  slate: "oklch(0.55 0.02 265)",
} as const;

export type IssueCategory = {
  key: string;
  label: string;
  count: number;
  severity: "critical" | "warning" | "info";
  href: string;
  description: string;
};

export function formatETB(amount: number): string {
  return `ETB ${amount.toLocaleString("en-ET", { maximumFractionDigits: 2 })}`;
}

export function aggregateTenantGrowth(tenants: { created_at: string }[]): MonthlyGrowthPoint[] {
  const byMonth = new Map<string, number>();
  for (const t of tenants) {
    const d = new Date(t.created_at);
    if (Number.isNaN(d.getTime())) continue;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    byMonth.set(key, (byMonth.get(key) ?? 0) + 1);
  }
  let cumulative = 0;
  return [...byMonth.entries()]
    .sort(([x], [y]) => x.localeCompare(y))
    .map(([month, count]) => {
      cumulative += count;
      const [y, m] = month.split("-");
      const label = new Date(Number(y), Number(m) - 1).toLocaleDateString("en-US", { month: "short", year: "2-digit" });
      return { month, label, count, cumulative };
    });
}

export function aggregateAuditActivity(logs: { created_at: string }[]): ChartSlice[] {
  const byDay = new Map<string, number>();
  for (const log of logs) {
    const d = new Date(log.created_at);
    if (Number.isNaN(d.getTime())) continue;
    const key = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    byDay.set(key, (byDay.get(key) ?? 0) + 1);
  }
  return [...byDay.entries()]
    .reverse()
    .map(([key, value], i) => ({ key, label: key, value, color: i % 2 === 0 ? CHART_COLORS.teal : CHART_COLORS.gold }))
    .slice(-14);
}
