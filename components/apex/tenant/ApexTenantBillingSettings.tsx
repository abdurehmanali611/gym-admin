"use client";

import { useMemo, useState } from "react";
import { differenceInCalendarDays, format, isValid, parseISO, startOfDay } from "date-fns";
import { CalendarDays, CalendarIcon, CircleDollarSign, FlaskConical, NotebookPen, Settings2, Sparkles, PauseCircle, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ApexTenantMetricTile, ApexTenantTabShell } from "@/components/apex/tenant/ApexTenantTabShell";
import { etb } from "@/lib/format";
import type { PricingRule, Tenant } from "@/lib/types";
import { cn } from "@/lib/utils";

function parseDay(value: string | null | undefined): Date | undefined {
  if (!value) return undefined;
  const d = parseISO(value);
  return isValid(d) ? startOfDay(d) : undefined;
}

function dayKey(d: Date | undefined): string {
  return d && isValid(d) ? format(d, "yyyy-MM-dd") : "";
}

/** The active catalog rule for this exact module set that covers the member limit (smallest cap first). */
export function catalogRuleFor(rules: PricingRule[], modules: string[], memberLimit: number): PricingRule | null {
  const key = [...modules].sort().join("|");
  return (
    rules
      .filter((r) => r.is_active && r.max_members >= memberLimit && [...r.modules].sort().join("|") === key)
      .sort((a, b) => a.max_members - b.max_members || a.id - b.id)[0] ?? null
  );
}

export type BillingValues = {
  setup_fee: string;
  yearly_fee: string;
  free_trial_ends_at: string | null;
  is_illustration: boolean;
  billing_hold: boolean;
  billing_notes: string;
};

type Props = {
  tenant: Tenant;
  rules: PricingRule[];
  canEdit: boolean;
  busy: boolean;
  onSave: (values: BillingValues) => void | Promise<void>;
};

export function ApexTenantBillingSettings({ tenant, rules, canEdit, busy, onSave }: Props) {
  const [setupFee, setSetupFee] = useState(String(Number(tenant.setup_fee)));
  const [yearlyFee, setYearlyFee] = useState(String(Number(tenant.yearly_fee)));
  const [notes, setNotes] = useState(tenant.billing_notes ?? "");
  const [illustration, setIllustration] = useState(Boolean(tenant.is_illustration));
  const [trialEnd, setTrialEnd] = useState<Date | undefined>(() => parseDay(tenant.free_trial_ends_at));
  const [trialOpen, setTrialOpen] = useState(false);
  const [hold, setHold] = useState(Boolean(tenant.billing_hold));

  const rule = useMemo(() => catalogRuleFor(rules, tenant.modules, tenant.member_limit), [rules, tenant.modules, tenant.member_limit]);
  const setupNum = Number(setupFee) || 0;
  const yearlyNum = Number(yearlyFee) || 0;
  const matchesCatalog = rule ? Number(rule.setup_fee) === setupNum && Number(rule.yearly_fee) === yearlyNum : false;

  const dirty =
    setupNum !== Number(tenant.setup_fee) ||
    yearlyNum !== Number(tenant.yearly_fee) ||
    notes.trim() !== (tenant.billing_notes ?? "").trim() ||
    illustration !== Boolean(tenant.is_illustration) ||
    hold !== Boolean(tenant.billing_hold) ||
    dayKey(trialEnd) !== dayKey(parseDay(tenant.free_trial_ends_at));

  const today = startOfDay(new Date());
  const trialLeft = trialEnd ? differenceInCalendarDays(trialEnd, today) : null;
  const trialBadge = hold ? (
    <Badge variant="warning">On hold</Badge>
  ) : illustration ? (
    <Badge variant="outline">Illustration</Badge>
  ) : trialLeft === null ? null : trialLeft >= 0 ? (
    <Badge variant="warning">Free trial · {trialLeft === 0 ? "ends today" : `${trialLeft} day${trialLeft === 1 ? "" : "s"} left`}</Badge>
  ) : (
    <Badge variant="outline">Trial ended</Badge>
  );

  const feeBadge = !rule ? <Badge variant="outline">No catalog rule</Badge> : matchesCatalog ? <Badge variant="success">Matches catalog</Badge> : <Badge variant="warning">Custom fees</Badge>;

  return (
    <ApexTenantTabShell
      title="Billing & fees"
      description="Fees, free trial, illustration mode and billing notes for this branch."
      icon={Settings2}
      tone="violet"
      actions={
        <>
          {trialBadge}
          {feeBadge}
        </>
      }
    >
      <div className="space-y-6">
        <div className="grid gap-3 sm:grid-cols-2">
          <ApexTenantMetricTile label="Catalog setup" value={rule ? etb(rule.setup_fee) : "—"} sub={rule ? `Up to ${rule.max_members.toLocaleString()} members` : "No rule covers these modules and limit"} />
          <ApexTenantMetricTile label="Catalog yearly" value={rule ? etb(rule.yearly_fee) : "—"} sub="From the pricing catalog" />
        </div>

        {rule && !matchesCatalog && canEdit ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[oklch(0.72_0.08_85/0.25)] bg-[oklch(0.55_0.04_85/0.08)] px-4 py-3">
            <div className="flex items-start gap-2.5">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[oklch(0.82_0.06_85)]" />
              <p className="text-sm text-muted-foreground">Current fees differ from the catalog for this module mix and member limit.</p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="apex-row-action"
              onClick={() => {
                setSetupFee(String(Number(rule.setup_fee)));
                setYearlyFee(String(Number(rule.yearly_fee)));
              }}
            >
              Use catalog pricing
            </Button>
          </div>
        ) : null}

        <section className="space-y-4 rounded-2xl border border-white/8 bg-white/3 p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <CircleDollarSign className="h-4 w-4 text-[oklch(0.78_0.06_85)]" />
            <h3 className="text-sm font-semibold">Fee amounts</h3>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="setup-fee">Setup fee (ETB)</Label>
              <Input id="setup-fee" type="number" min={0} step="0.01" value={setupFee} onChange={(e) => setSetupFee(e.target.value)} disabled={!canEdit} className="h-11 tabular-nums" />
              <p className="text-[11px] text-muted-foreground">One-time onboarding charge.</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="yearly-fee">Yearly fee (ETB)</Label>
              <Input id="yearly-fee" type="number" min={0} step="0.01" value={yearlyFee} onChange={(e) => setYearlyFee(e.target.value)} disabled={!canEdit} className="h-11 tabular-nums" />
              <p className="text-[11px] text-muted-foreground">Charged every year. The gym is shown this amount, including on its unpaid yearly invoice.</p>
            </div>
          </div>
        </section>

        <section className="space-y-4 rounded-2xl border border-white/8 bg-white/3 p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-[oklch(0.72_0.08_195)]" />
            <h3 className="text-sm font-semibold">Free trial</h3>
          </div>
          <div className="space-y-2">
            <Label>Trial end date</Label>
            <div className="flex flex-wrap items-center gap-2">
              <Popover open={trialOpen} onOpenChange={setTrialOpen}>
                <PopoverTrigger asChild>
                  <Button type="button" variant="outline" disabled={!canEdit} className={cn("h-11 min-w-64 flex-1 justify-start gap-2 px-3 font-normal sm:max-w-sm", !trialEnd && "text-muted-foreground")}>
                    <CalendarIcon className="h-4 w-4 shrink-0 text-[oklch(0.75_0.05_85)]" />
                    {trialEnd ? <span className="tabular-nums">{format(trialEnd, "PPP")}</span> : <span>Select trial end date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto border-border/70 p-0 shadow-xl" align="start" sideOffset={6}>
                  <Calendar
                    mode="single"
                    selected={trialEnd}
                    captionLayout="dropdown"
                    defaultMonth={trialEnd ?? new Date()}
                    onSelect={(date) => {
                      setTrialEnd(date ? startOfDay(date) : undefined);
                      setTrialOpen(false);
                    }}
                    disabled={{ before: today }}
                  />
                  <div className="flex items-center justify-between gap-2 border-t border-border/60 px-3 py-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-8 text-xs"
                      onClick={() => {
                        setTrialEnd(undefined);
                        setTrialOpen(false);
                      }}
                    >
                      Clear
                    </Button>
                    <Button type="button" size="sm" variant="secondary" className="h-8 text-xs" onClick={() => setTrialOpen(false)}>
                      Done
                    </Button>
                  </div>
                </PopoverContent>
              </Popover>
              {trialEnd && canEdit ? (
                <Button type="button" size="icon" variant="outline" className="h-11 w-11 shrink-0" aria-label="Clear trial end date" onClick={() => setTrialEnd(undefined)}>
                  <X className="h-4 w-4" />
                </Button>
              ) : null}
            </div>
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Optional. The manager is asked for the setup fee in the last 7 days of the trial; if it is not sent by the last day, the gym’s staff can’t sign in. The first yearly fee then falls due at the end of that year.
              {trialEnd ? ` Ends ${format(trialEnd, "EEEE, MMM d, yyyy")}.` : ""}
            </p>
          </div>
        </section>

        <section className="space-y-4 rounded-2xl border border-white/8 bg-white/3 p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <NotebookPen className="h-4 w-4 text-[oklch(0.72_0.08_300)]" />
            <h3 className="text-sm font-semibold">Notes & enforcement</h3>
          </div>
          <div className="space-y-2">
            <Label htmlFor="billing-notes">Apex billing notes</Label>
            <Textarea id="billing-notes" rows={4} className="min-h-26 resize-none" disabled={!canEdit} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Discounts, legacy terms, follow-up reminders…" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
          <label htmlFor="illustration" className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-white/8 bg-black/15 px-4 py-3.5 transition-colors hover:border-white/14">
            <span className="flex min-w-0 items-start gap-3">
              <FlaskConical className="mt-0.5 size-4 shrink-0 text-[oklch(0.78_0.1_300)]" />
              <span className="min-w-0">
                <span className="block text-sm font-medium">Illustration branch</span>
                <span className="block text-xs text-muted-foreground">Demo branch: never overdue or locked, no renewals.</span>
              </span>
            </span>
            <Switch id="illustration" checked={illustration} disabled={!canEdit} onCheckedChange={setIllustration} />
          </label>
          <label htmlFor="billing-hold" className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-white/8 bg-black/15 px-4 py-3.5 transition-colors hover:border-white/14">
            <span className="flex min-w-0 items-start gap-3">
              <PauseCircle className="mt-0.5 size-4 shrink-0 text-[oklch(0.8_0.12_75)]" />
              <span className="min-w-0">
                <span className="block text-sm font-medium">Billing hold</span>
                <span className="block text-xs text-muted-foreground">Pauses billing and blocks staff until released.</span>
              </span>
            </span>
            <Switch id="billing-hold" checked={hold} disabled={!canEdit} onCheckedChange={setHold} />
          </label>
          </div>
        </section>

        {canEdit ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-4">
            <p className="text-xs text-muted-foreground">{dirty ? "You have unsaved billing changes." : "All billing settings are saved."}</p>
            <Button
              size="sm"
              variant="apex"
              className="min-w-40"
              disabled={busy || !dirty}
              onClick={() =>
                onSave({
                  setup_fee: setupNum.toFixed(2),
                  yearly_fee: yearlyNum.toFixed(2),
                  free_trial_ends_at: trialEnd ? dayKey(trialEnd) : null,
                  is_illustration: illustration,
                  billing_hold: hold,
                  billing_notes: notes.trim(),
                })
              }
            >
              {busy ? "Saving…" : "Save billing settings"}
            </Button>
          </div>
        ) : null}
      </div>
    </ApexTenantTabShell>
  );
}
