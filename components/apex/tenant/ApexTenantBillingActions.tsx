"use client";

import { CreditCard, Landmark, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ApexTenantMetricTile, ApexTenantTabShell } from "@/components/apex/tenant/ApexTenantTabShell";
import { ApexApproveRejectActions } from "@/components/apex/layout/ApexApproveRejectActions";
import { StatusBadge } from "@/components/console/common";
import { etb, fmtDate, titleCase } from "@/lib/format";
import type { Invoice, Tenant } from "@/lib/types";
import type { TenantPayment } from "@/lib/apex/tenantReporting";

type Props = {
  tenant: Tenant;
  invoices: Invoice[];
  payments: TenantPayment[];
  busyId: number | null;
  canDecide: boolean;
  onApprove: (paymentId: number) => void | Promise<void>;
  onReject: (paymentId: number, reason: string) => void | Promise<void>;
  onOpenAccess: () => void;
};

function PaymentSection({
  title,
  kind,
  invoices,
  payments,
  busyId,
  canDecide,
  onApprove,
  onReject,
}: {
  title: string;
  kind: "setup" | "yearly";
} & Pick<Props, "invoices" | "payments" | "busyId" | "canDecide" | "onApprove" | "onReject">) {
  const own = invoices.filter((i) => i.kind === kind);
  const settled = own.length > 0 && own.every((i) => i.status === "paid");
  const pending = payments.find((p) => p.kind === kind && p.status === "pending");
  const owing = own.filter((i) => i.status === "due" || i.status === "overdue");

  return (
    <section className="space-y-3 rounded-xl border border-white/8 bg-white/3 p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{title}</h3>
        {settled ? (
          <Badge variant="success">Paid</Badge>
        ) : pending ? (
          <Badge variant="warning">Action needed</Badge>
        ) : owing.length ? (
          <Badge variant="outline">Awaiting gym</Badge>
        ) : (
          <Badge variant="outline">Quiet</Badge>
        )}
      </div>
      {pending ? (
        <>
          <p className="text-xs text-muted-foreground">
            {etb(pending.amount)} via {titleCase(pending.method)} · Ref: <span className="font-mono text-foreground/90">{pending.reference || "cash"}</span>
          </p>
          {canDecide ? (
            <ApexApproveRejectActions
              busy={busyId === pending.id}
              approveLabel={`Approve ${kind}`}
              rejectTitle={`Reject ${kind} payment`}
              onApprove={() => onApprove(pending.id)}
              onReject={(reason) => onReject(pending.id, reason)}
            />
          ) : (
            <p className="text-xs text-muted-foreground">You cannot decide payments.</p>
          )}
        </>
      ) : settled ? (
        <p className="text-xs text-muted-foreground">{kind === "setup" ? "Setup fee already approved." : "Yearly fee is up to date."}</p>
      ) : owing.length ? (
        <p className="text-xs text-muted-foreground">
          {owing.length} invoice{owing.length === 1 ? "" : "s"} unpaid ({etb(owing.reduce((s, i) => s + Number(i.amount), 0))}). Nothing submitted yet.
        </p>
      ) : (
        <p className="text-xs text-muted-foreground">No {kind} invoice has been issued.</p>
      )}
    </section>
  );
}

export function ApexTenantBillingActions({ tenant, invoices, payments, busyId, canDecide, onApprove, onReject, onOpenAccess }: Props) {
  const setupPaid = invoices.some((i) => i.kind === "setup" && i.status === "paid");
  const paidYearly = invoices.filter((i) => i.kind === "yearly" && i.status === "paid");
  const paidUntil = paidYearly
    .map((i) => i.period_end)
    .filter(Boolean)
    .sort()
    .pop();
  const common = { invoices, payments, busyId, canDecide, onApprove, onReject };

  return (
    <ApexTenantTabShell
      title="Billing actions"
      description="Approve or reject payments and check the account standing for this gym."
      icon={CreditCard}
      tone="gold"
      actions={<StatusBadge status={tenant.status} />}
    >
      <div className="space-y-6">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <ApexTenantMetricTile label="Setup fee" value={etb(tenant.setup_fee)} sub={setupPaid ? "Approved" : "Pending approval"} />
          <ApexTenantMetricTile label="Yearly fee" value={etb(tenant.yearly_fee)} sub="Per year" />
          <ApexTenantMetricTile label="Paid until" value={paidUntil ? fmtDate(paidUntil) : "—"} sub={`${paidYearly.length} year${paidYearly.length === 1 ? "" : "s"} paid`} />
          <ApexTenantMetricTile label="Member limit" value={tenant.member_limit.toLocaleString()} sub="Priced into the fees" />
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <PaymentSection title="Setup payment" kind="setup" {...common} />
          <PaymentSection title="Yearly payment" kind="yearly" {...common} />
          <section className="space-y-3 rounded-xl border border-white/8 bg-white/3 p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">Account standing</h3>
              <StatusBadge status={tenant.status} />
            </div>
            <p className="text-xs text-muted-foreground">
              {tenant.status_reason || "Suspending or locking a gym blocks its staff from signing in until it is activated again."}
            </p>
            <Button size="sm" variant="outline" className="apex-row-action gap-1.5" onClick={onOpenAccess}>
              <ShieldAlert className="h-3.5 w-3.5" />
              Manage access
            </Button>
          </section>
        </div>

        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <Landmark className="h-3.5 w-3.5 shrink-0" />
          Verify the transfer reference before approving. Approving a payment marks every invoice on it as paid.
        </p>
      </div>
    </ApexTenantTabShell>
  );
}
