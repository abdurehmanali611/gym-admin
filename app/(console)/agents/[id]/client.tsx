"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api, apiAll } from "@/lib/api";
import { etb, fmtDateTime, titleCase } from "@/lib/format";
import type { Agent, Commission, Tenant } from "@/lib/types";
import { useLoad } from "@/lib/use-load";
import {
  EmptyState,
  ErrorBanner,
  Field,
  PageHeader,
  Panel,
  StatCard,
  StatusBadge,
  TableSkeleton,
} from "@/components/console/common";

export default function AgentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const agent = useLoad(() => api<Agent>(`/apex/agents/${id}/`), [id]);
  const report = useLoad(
    () =>
      api<Commission>(`/apex/agents/${id}/commission/`, {
        params: { ...(from ? { from } : {}), ...(to ? { to } : {}) },
      }),
    [id, from, to],
  );
  const tenants = useLoad(async () => (await apiAll<Tenant>("/apex/tenants/")).filter((t) => String(t.sales_agent) === id), [id]);

  const r = report.data;
  return (
    <>
      <Button asChild variant="ghost" size="sm" className="mb-2">
        <Link href="/agents">
          <ArrowLeft className="size-4" /> Sales agents
        </Link>
      </Button>
      <PageHeader
        title={agent.data?.name ?? "Sales agent"}
        description={
          agent.data
            ? `${Number(agent.data.setup_percent)}% of setup fees and ${Number(agent.data.yearly_percent)}% of yearly fees, counted when an apex payment is approved.`
            : undefined
        }
      />
      {agent.error ? <ErrorBanner message={agent.error} onRetry={agent.reload} /> : null}

      <div className="mb-4 flex flex-wrap items-end gap-3">
        <Field label="From">
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </Field>
        <Field label="To">
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </Field>
        {from || to ? (
          <Button
            variant="outline"
            onClick={() => {
              setFrom("");
              setTo("");
            }}
          >
            Clear dates
          </Button>
        ) : null}
        {r ? (
          <p className="pb-2 text-xs text-muted-foreground">
            Showing {r.range.from} to {r.range.to}
          </p>
        ) : null}
      </div>

      {report.error ? <ErrorBanner message={report.error} onRetry={report.reload} /> : null}
      {report.loading && !r ? (
        <TableSkeleton rows={3} />
      ) : r ? (
        <>
          <div className="mb-6 grid gap-3 sm:grid-cols-3">
            <StatCard label="Commission earned" value={etb(r.commission.total)} tone="good" />
            <StatCard label="On setup fees" value={etb(r.commission.setup)} hint={`${etb(r.base.setup)} paid at ${Number(r.rule.setup_percent)}%`} />
            <StatCard label="On yearly fees" value={etb(r.commission.yearly)} hint={`${etb(r.base.yearly)} paid at ${Number(r.rule.yearly_percent)}%`} />
          </div>
          <Panel title="Payments counted" className="mb-6">
            {r.lines.length === 0 ? (
              <EmptyState title="No approved payments in this range" hint="Commission appears once an apex payment for a referred tenant is approved." />
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Approved</TableHead>
                      <TableHead>Tenant</TableHead>
                      <TableHead>Fee</TableHead>
                      <TableHead className="text-right">Paid</TableHead>
                      <TableHead className="text-right">Rate</TableHead>
                      <TableHead className="text-right">Commission</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {r.lines.map((l, i) => (
                      <TableRow key={`${l.payment_id}-${i}`}>
                        <TableCell>{fmtDateTime(l.decided_at)}</TableCell>
                        <TableCell>{l.tenant.name}</TableCell>
                        <TableCell>{titleCase(l.kind)}</TableCell>
                        <TableCell className="text-right">{etb(l.amount)}</TableCell>
                        <TableCell className="text-right">{Number(l.percent)}%</TableCell>
                        <TableCell className="text-right font-medium">{etb(l.commission)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </Panel>
        </>
      ) : null}

      <Panel title="Referred tenants">
        {tenants.error ? <ErrorBanner message={tenants.error} onRetry={tenants.reload} /> : null}
        {tenants.loading && !tenants.data ? (
          <TableSkeleton rows={2} />
        ) : (tenants.data ?? []).length === 0 ? (
          <EmptyState title="No tenants credited to this agent" hint="Set the sales agent on a tenant's page, or link a won lead to a tenant." />
        ) : (
          <ul className="divide-y text-sm">
            {(tenants.data ?? []).map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 py-2">
                <Link href={`/tenants/${t.tin}`} className="font-medium hover:text-primary hover:underline">
                  {t.name}
                </Link>
                <span className="text-muted-foreground">
                  {t.tin} · setup {etb(t.setup_fee)} · yearly {etb(t.yearly_fee)}
                </span>
                <StatusBadge status={t.status} />
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
