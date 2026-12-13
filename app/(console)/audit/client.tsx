"use client";

import { useMemo } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { FileText } from "lucide-react";
import { apiAll } from "@/lib/api";
import { fmtDateTime } from "@/lib/format";
import type { AuditRow, Tenant } from "@/lib/types";
import { useLoad } from "@/lib/use-load";
import { ApexDataTable } from "@/components/apex/layout/ApexDataTable";
import { ApexPageHeader } from "@/components/apex/layout/ApexPageHeader";
import { ApexPanel } from "@/components/apex/layout/ApexPanel";
import { ApexErrorAlert } from "@/components/apex/layout/ApexErrorAlert";
import { ApexEmptyState } from "@/components/apex/layout/ApexEmptyState";
import { ApexTableSkeleton } from "@/components/apex/layout/ApexTableSkeleton";

export default function AuditPage() {
  const logs = useLoad(() => apiAll<AuditRow>("/audit/"), []);
  const tenants = useLoad(() => apiAll<Tenant>("/apex/tenants/").catch(() => [] as Tenant[]), []);
  const rows = logs.data ?? [];
  const tenantName = useMemo(() => new Map((tenants.data ?? []).map((t) => [t.id, t.name])), [tenants.data]);

  const columns = useMemo<ColumnDef<AuditRow>[]>(
    () => [
      {
        id: "when",
        header: "When",
        meta: { label: "When" },
        accessorFn: (a) => a.created_at,
        cell: ({ row }) => <span className="whitespace-nowrap">{fmtDateTime(row.original.created_at)}</span>,
      },
      { id: "actor", header: "Actor", meta: { label: "Actor" }, accessorFn: (a) => a.actor_name || "system", cell: ({ row }) => row.original.actor_name || "system" },
      { id: "action", header: "Action", meta: { label: "Action" }, accessorFn: (a) => a.action, cell: ({ row }) => <span className="font-mono text-xs">{row.original.action}</span> },
      {
        id: "entity",
        header: "Entity",
        meta: { label: "Entity" },
        accessorFn: (a) => `${a.entity} ${a.entity_id}`,
        cell: ({ row }) => (
          <span>
            {row.original.entity}
            {row.original.entity_id ? ` #${row.original.entity_id}` : ""}
          </span>
        ),
      },
      {
        id: "branch",
        header: "Branch",
        meta: { label: "Branch" },
        accessorFn: (a) => (a.tenant != null ? (tenantName.get(a.tenant) ?? `#${a.tenant}`) : ""),
        cell: ({ row }) => (row.original.tenant != null ? (tenantName.get(row.original.tenant) ?? `#${row.original.tenant}`) : "—"),
      },
      {
        id: "detail",
        header: "Detail",
        meta: { label: "Detail" },
        accessorFn: (a) => (Object.keys(a.detail ?? {}).length ? JSON.stringify(a.detail) : ""),
        cell: ({ row }) => {
          const text = Object.keys(row.original.detail ?? {}).length ? JSON.stringify(row.original.detail) : "";
          return (
            <span className="block max-w-xs truncate font-mono text-xs text-muted-foreground" title={text}>
              {text || "—"}
            </span>
          );
        },
      },
    ],
    [tenantName],
  );

  return (
    <div className="space-y-6">
      <ApexPageHeader title="Audit log" description="Every approval, lock and change made on the platform, newest first." />
      {logs.error ? <ApexErrorAlert message={logs.error} /> : null}
      <ApexPanel contentClassName="p-4 sm:p-6">
        {logs.loading && !logs.data ? (
          <ApexTableSkeleton cols={6} />
        ) : rows.length === 0 ? (
          <ApexEmptyState icon={FileText} title="No audit entries yet" description="Actions taken on the platform are recorded here." />
        ) : (
          <ApexDataTable data={rows} columns={columns} noun="entries" pageSize={10} showToolbar searchPlaceholder="Search actor, action, entity, branch…" />
        )}
      </ApexPanel>
    </div>
  );
}
