"use client";

import { Badge } from "@/components/ui/badge";
import { ApexPageHeader } from "@/components/apex/layout/ApexPageHeader";
import { ApexPanel } from "@/components/apex/layout/ApexPanel";
import { PaymentRequestsPanel } from "@/components/apex/payments/PaymentRequestsPanel";
import { useApexDashboard } from "@/lib/apex/dashboard-context";

type PaymentKind = "setup" | "yearly";

const META = {
  setup: {
    title: "Setup payments",
    description: "One-time setup fee submissions — verify references, then approve or reject each gym.",
    badgeKey: "pendingSetupPayments",
  },
  yearly: {
    title: "Yearly payments",
    description: "Yearly subscription fees — verify references, then approve to keep each gym unlocked.",
    badgeKey: "pendingYearlyPayments",
  },
} as const;

/** One payment queue: the requests of one kind under status tabs and a snapshot. */
export function ApexPaymentsQueue({ kind }: { kind: PaymentKind }) {
  const meta = META[kind];
  const { summary } = useApexDashboard();
  const waiting = summary?.[meta.badgeKey] ?? 0;
  return (
    <div className="space-y-8">
      <ApexPageHeader title={meta.title} description={meta.description} actions={waiting > 0 ? <Badge variant="secondary">{waiting} pending</Badge> : null} />
      <ApexPanel>
        <PaymentRequestsPanel view={kind} />
      </ApexPanel>
    </div>
  );
}
