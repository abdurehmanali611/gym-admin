"use client";

import { useMemo } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Receipt } from "lucide-react";
import { ApexDataTable } from "@/components/apex/layout/ApexDataTable";
import { ApexApproveRejectActions } from "@/components/apex/layout/ApexApproveRejectActions";
import { ApexEmptyState } from "@/components/apex/layout/ApexEmptyState";
import { ApexTenantTabShell } from "@/components/apex/tenant/ApexTenantTabShell";
import { Badge } from "@/components/ui/badge";
import { etb, fmtDateTime, titleCase } from "@/lib/format";
import type { TenantPayment } from "@/lib/apex/tenantReporting";

type Props = {
  payments: TenantPayment[];
  busyId: number | null;
  canDecide: boolean;
  onApprove: (paymentId: number) => void | Promise<void>;
  onReject: (paymentId: number, reason: string) => void | Promise<void>;
};

function statusBadge(status: TenantPayment["status"]) {
  if (status === "approved") return <Badge variant="success">Approved</Badge>;
  if (status === "pending") return <Badge variant="warning">Pending</Badge>;
  return <Badge variant="destructive">Rejected</Badge>;
}

export function ApexTenantPaymentsTable({ payments, busyId, canDecide, onApprove, onReject }: Props) {
  const pendingCount = payments.filter((p) => p.status === "pending").length;

  const columns = useMemo<ColumnDef<TenantPayment>[]>(
    () => [
      { id: "kind", header: "Kind", meta: { label: "Kind" }, accessorFn: (p) => p.kind, cell: ({ row }) => <span className="font-medium capitalize">{row.original.kind}</span> },
      { id: "amount", header: "Amount", meta: { label: "Amount" }, accessorFn: (p) => p.amount, cell: ({ row }) => <span className="tabular-nums">{etb(row.original.amount)}</span> },
      { id: "channel", header: "Channel", meta: { label: "Channel" }, accessorFn: (p) => p.method, cell: ({ row }) => <span className="text-sm">{titleCase(row.original.method)}</span> },
      {
        id: "reference",
        header: "Reference",
        meta: { label: "Reference" },
        accessorFn: (p) => p.reference,
        cell: ({ row }) => <span className="block max-w-40 truncate font-mono text-xs text-muted-foreground">{row.original.reference || "cash"}</span>,
      },
      { id: "status", header: "Status", meta: { label: "Status" }, accessorFn: (p) => p.status, cell: ({ row }) => statusBadge(row.original.status) },
      {
        id: "submitted",
        header: "Submitted",
        meta: { label: "Submitted" },
        accessorFn: (p) => p.createdAt,
        cell: ({ row }) => <span className="whitespace-nowrap text-sm text-muted-foreground">{fmtDateTime(row.original.createdAt)}</span>,
      },
      {
        id: "actions",
        header: () => <div className="text-right">Actions</div>,
        enableSorting: false,
        enableHiding: false,
        minSize: 220,
        meta: { className: "whitespace-nowrap", headerClassName: "whitespace-nowrap" },
        cell: ({ row }) => (
          <div className="flex justify-end whitespace-nowrap">
            {row.original.status === "pending" && canDecide ? (
              <ApexApproveRejectActions
                busy={busyId === row.original.id}
                rejectTitle={`Reject ${row.original.kind} payment`}
                onApprove={() => onApprove(row.original.id)}
                onReject={(reason) => onReject(row.original.id, reason)}
              />
            ) : (
              <span className="max-w-40 truncate text-xs text-muted-foreground" title={row.original.note || undefined}>
                {row.original.status === "rejected" && row.original.note ? row.original.note : "—"}
              </span>
            )}
          </div>
        ),
      },
    ],
    [busyId, canDecide, onApprove, onReject],
  );

  return (
    <ApexTenantTabShell
      title="Payment history"
      description="Approve or reject pending submissions from this gym."
      icon={Receipt}
      tone="gold"
      contentClassName="px-0 py-0"
      actions={pendingCount > 0 ? <Badge variant="warning">{pendingCount} pending</Badge> : <Badge variant="outline">{payments.length} total</Badge>}
    >
      {payments.length === 0 ? (
        <div className="px-5 py-5 sm:px-6">
          <ApexEmptyState icon={Receipt} title="No payment submissions" description="Setup and yearly proofs will list here once submitted." />
        </div>
      ) : (
        <ApexDataTable data={payments} columns={columns} noun="payments" pageSize={10} />
      )}
    </ApexTenantTabShell>
  );
}
