"use client";

import { Suspense, useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { ApexDashboardProvider } from "@/lib/apex/dashboard-context";
import { ApexShell } from "@/components/apex/ApexShell";
import { ApexPageLoader } from "@/components/apex/ApexPageLoader";
import { ChangePasswordForm } from "./change-password";
import { CreateTenantSheetProvider } from "./create-tenant-sheet";

/** Auth gate, then the hotcol-style Apex shell around every console page. */
export function ConsoleShell({ children }: { children: ReactNode }) {
  const { user, status } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "anon") router.replace("/");
  }, [status, router]);

  if (status !== "ready" || !user) return <ApexPageLoader fullScreen label="Verifying session…" />;
  if (user.must_change_password) return <ChangePasswordForm forced />;
  return (
    <CreateTenantSheetProvider>
      <ApexDashboardProvider>
        <Suspense fallback={<ApexPageLoader fullScreen label="Loading…" />}>
          <ApexShell>{children}</ApexShell>
        </Suspense>
      </ApexDashboardProvider>
    </CreateTenantSheetProvider>
  );
}
