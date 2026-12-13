"use client";

import { Activity, AlertTriangle, Lock, PauseCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export function ApexTenantListSummary({ tenants, total }: { tenants: { status: string }[]; total: number }) {
  const count = (s: string) => tenants.filter((t) => t.status === s).length;
  const chips = [
    { label: "Active", value: count("active"), icon: Activity, tone: "text-[oklch(0.92_0.04_155)]" },
    { label: "Pending", value: count("pending"), icon: AlertTriangle, tone: "text-[oklch(0.92_0.05_75)]" },
    { label: "Suspended", value: count("suspended"), icon: PauseCircle, tone: "text-[oklch(0.92_0.03_300)]" },
    { label: "Locked", value: count("locked"), icon: Lock, tone: "text-[oklch(0.92_0.04_25)]" },
  ].filter((c) => c.value > 0);
  if (chips.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs text-muted-foreground">{total} total</span>
      {chips.map((c) => {
        const Icon = c.icon;
        return (
          <span key={c.label} className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/4 px-3 py-1 text-xs font-medium">
            <Icon className={cn("h-3 w-3", c.tone)} />
            <span className={c.tone}>{c.value}</span>
            <span className="text-muted-foreground">{c.label}</span>
          </span>
        );
      })}
    </div>
  );
}
