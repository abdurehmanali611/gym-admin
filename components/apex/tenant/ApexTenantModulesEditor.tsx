"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Layers3 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { ApexTenantMetricTile, ApexTenantTabShell } from "@/components/apex/tenant/ApexTenantTabShell";
import { catalogRuleFor } from "@/components/apex/tenant/ApexTenantBillingSettings";
import { etb } from "@/lib/format";
import { MODULES, type PricingRule, type Tenant } from "@/lib/types";
import { cn } from "@/lib/utils";

type Props = {
  tenant: Tenant;
  rules: PricingRule[];
  busy: boolean;
  canEdit: boolean;
  onSave: (modules: string[], fees: { setup_fee: string; yearly_fee: string } | null) => void | Promise<void>;
};

export function ApexTenantModulesEditor({ tenant, rules, busy, canEdit, onSave }: Props) {
  const [selected, setSelected] = useState<Set<string>>(() => new Set(tenant.modules));

  const modules = useMemo(() => MODULES.map((m) => m.key).filter((k) => selected.has(k)), [selected]);
  const currentRule = useMemo(() => catalogRuleFor(rules, tenant.modules, tenant.member_limit), [rules, tenant.modules, tenant.member_limit]);
  const rule = useMemo(() => catalogRuleFor(rules, modules, tenant.member_limit), [rules, modules, tenant.member_limit]);

  // Fees follow the catalog unless they were set by hand.
  const feesMatchCatalog = currentRule ? Number(currentRule.setup_fee) === Number(tenant.setup_fee) && Number(currentRule.yearly_fee) === Number(tenant.yearly_fee) : false;
  const [recalc, setRecalc] = useState(feesMatchCatalog);

  const changed = modules.length !== tenant.modules.length || modules.some((m) => !tenant.modules.includes(m));
  const willRecalc = recalc && rule !== null;
  const noRule = rule === null;

  const toggle = (key: string, on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(key);
      else next.delete(key);
      return next;
    });

  return (
    <ApexTenantTabShell
      title="Modules"
      description="Toggle product modules for this branch. Catalog fees follow the selected mix."
      icon={Layers3}
      tone="teal"
      actions={<Badge variant="outline">{selected.size} selected</Badge>}
    >
      <div className="space-y-6">
        <div className="grid gap-3 sm:grid-cols-2">
          <ApexTenantMetricTile label="Catalog setup" value={rule ? etb(rule.setup_fee) : "—"} sub={rule ? `For this mix, up to ${rule.max_members.toLocaleString()} members` : "No rule covers this mix and member limit"} />
          <ApexTenantMetricTile label="Catalog yearly" value={rule ? etb(rule.yearly_fee) : "—"} sub={feesMatchCatalog ? "Fees currently follow the catalog" : "Current fees are custom"} />
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          {MODULES.map((m) => {
            const checked = selected.has(m.key);
            return (
              <label
                key={m.key}
                htmlFor={`mod-${m.key}`}
                className={cn(
                  "flex items-start gap-3 rounded-xl border px-3.5 py-3 transition-colors",
                  canEdit && !m.required ? "cursor-pointer" : "cursor-default",
                  checked ? "border-[oklch(0.62_0.1_195/0.35)] bg-[oklch(0.45_0.05_195/0.12)]" : "border-white/8 bg-white/3 hover:border-white/14 hover:bg-white/5",
                )}
              >
                <Checkbox id={`mod-${m.key}`} className="mt-0.5" checked={checked} disabled={!canEdit || m.required} onCheckedChange={(v) => toggle(m.key, Boolean(v))} />
                <span className="min-w-0">
                  <span className="flex items-center gap-2 text-sm font-medium">
                    {m.label}
                    {m.required ? <span className="text-[10px] font-semibold uppercase tracking-wider text-primary">Required</span> : null}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">{m.description}</span>
                </span>
              </label>
            );
          })}
        </div>

        {noRule ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-[oklch(0.72_0.12_75/0.3)] bg-[oklch(0.55_0.08_75/0.08)] px-4 py-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[oklch(0.8_0.12_75)]" />
            <p className="text-sm text-muted-foreground">No active pricing rule covers this exact module mix for {tenant.member_limit.toLocaleString()} members. Fees stay as they are; add a rule in the pricing catalog to price it.</p>
          </div>
        ) : null}

        {canEdit ? (
          <label htmlFor="recalc-fees" className={cn("flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-white/3 px-4 py-3", noRule ? "opacity-60" : "cursor-pointer")}>
            <div>
              <p className="text-sm font-medium">Recalculate fees on save</p>
              <p className="text-xs text-muted-foreground">Set the setup and yearly fee from the catalog when the modules change.</p>
            </div>
            <Switch id="recalc-fees" checked={willRecalc} disabled={noRule} onCheckedChange={setRecalc} />
          </label>
        ) : null}

        {canEdit ? (
          <div className="flex flex-wrap items-center gap-3">
            <Button
              size="sm"
              variant="apex"
              disabled={busy || !changed}
              onClick={() => onSave(modules, willRecalc && rule ? { setup_fee: Number(rule.setup_fee).toFixed(2), yearly_fee: Number(rule.yearly_fee).toFixed(2) } : null)}
            >
              Save modules{willRecalc ? " & recalc fees" : ""}
            </Button>
            {changed ? <p className="text-xs text-muted-foreground">Unsaved module changes.</p> : null}
          </div>
        ) : null}
      </div>
    </ApexTenantTabShell>
  );
}
