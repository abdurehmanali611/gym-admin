"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { api, apiAll, errorText } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { ApexPayment, ApexSummary } from "@/lib/types";

/** Counts that drive the sidebar badges, header pill and dashboard. Mapped from the REST endpoints. */
export type DashboardSummary = {
  totalTenants: number;
  activeTenants: number;
  pendingTenants: number;
  suspendedTenants: number;
  lockedTenants: number;
  pendingPayments: number;
  pendingSetupPayments: number;
  pendingYearlyPayments: number;
  inactiveTenants: number;
  /** Pending branch requests: new gyms waiting to become tenants. */
  newSignups: number;
  pendingBranchRequests: number;
  unreadSupport: number;
  openSupport: number;
  overdueInvoices: number;
  overdueAmount: string;
  revenue: ApexSummary["revenue"] | null;
};

type Ctx = {
  summary: DashboardSummary | null;
  loading: boolean;
  error: string | null;
  refresh: (force?: boolean) => Promise<void>;
};

const ApexDashboardContext = createContext<Ctx | null>(null);

export function ApexDashboardProvider({ children }: { children: ReactNode }) {
  const { can } = useAuth();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const first = useRef(true);
  const canPlatform = can("platform");
  const canSupport = can("support");
  const canRequests = can("branches");

  const refresh = useCallback(async () => {
    if (first.current) setLoading(true);
    setError(null);
    try {
      const [s, unread, requests, submitted] = await Promise.all([
        canPlatform ? api<ApexSummary>("/apex/summary/") : Promise.resolve(null),
        canSupport ? api<{ threads: number }>("/support/threads/unread-count/").catch(() => ({ threads: 0 })) : Promise.resolve({ threads: 0 }),
        canRequests && !canPlatform
          ? apiAll<unknown>("/branch-requests/", { status: "pending" }).then((r) => r.length).catch(() => 0)
          : Promise.resolve(0),
        canPlatform ? apiAll<ApexPayment>("/apex/payments/", { status: "submitted" }).catch(() => [] as ApexPayment[]) : Promise.resolve([] as ApexPayment[]),
      ]);
      const gymSignups = canPlatform ? await apiAll<{ status: string }>("/apex/gym-signups/").catch(() => []) : [];
      const waitingGyms = gymSignups.filter((g) => g.status === "pending").length;
      const by = s?.tenants.by_status;
      setSummary({
        totalTenants: s?.tenants.total ?? 0,
        activeTenants: by?.active ?? 0,
        pendingTenants: by?.pending ?? 0,
        suspendedTenants: by?.suspended ?? 0,
        lockedTenants: by?.locked ?? 0,
        pendingPayments: s?.payments_waiting ?? 0,
        pendingSetupPayments: submitted.filter((p) => p.lines.some((l) => l.kind === "setup")).length + waitingGyms,
        pendingYearlyPayments: submitted.filter((p) => p.lines.some((l) => l.kind === "yearly")).length,
        inactiveTenants: (by?.suspended ?? 0) + (by?.locked ?? 0),
        newSignups: s?.pending_branch_requests ?? requests,
        pendingBranchRequests: s?.pending_branch_requests ?? requests,
        unreadSupport: unread.threads,
        openSupport: s?.open_support_threads ?? 0,
        overdueInvoices: s?.overdue_invoices.count ?? 0,
        overdueAmount: s?.overdue_invoices.amount ?? "0",
        revenue: s?.revenue ?? null,
      });
    } catch (e) {
      setError(errorText(e));
    } finally {
      first.current = false;
      setLoading(false);
    }
  }, [canPlatform, canSupport, canRequests]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
    const t = setInterval(() => document.visibilityState === "visible" && void refresh(), 30_000);
    return () => clearInterval(t);
  }, [refresh]);

  const value = useMemo(() => ({ summary, loading, error, refresh }), [summary, loading, error, refresh]);
  return <ApexDashboardContext.Provider value={value}>{children}</ApexDashboardContext.Provider>;
}

export function useApexDashboard() {
  const ctx = useContext(ApexDashboardContext);
  if (!ctx) throw new Error("useApexDashboard must be used within ApexDashboardProvider");
  return ctx;
}
