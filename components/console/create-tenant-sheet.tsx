"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Building2, CheckCircle2, Handshake, KeyRound, Layers3, Tags, UserCog } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ApiError, api, apiAll, errorText } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { etb } from "@/lib/format";
import { MODULES, type Agent, type PricingRule, type Tenant } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ApexFilterCombobox } from "@/components/apex/layout/ApexFilterCombobox";
import { ApexLogoUpload } from "@/components/apex/ApexLogoUpload";
import { Field } from "./common";

type Ctx = { open: () => void };
const SheetCtx = createContext<Ctx | null>(null);

export function useCreateTenantSheet() {
  const v = useContext(SheetCtx);
  if (!v) throw new Error("useCreateTenantSheet must be used inside CreateTenantSheetProvider");
  return v;
}

export function CreateTenantSheetProvider({ children }: { children: ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const open = useCallback(() => setOpen(true), []);
  const value = useMemo(() => ({ open }), [open]);
  return (
    <SheetCtx.Provider value={value}>
      {children}
      <CreateTenantSheet open={isOpen} onOpenChange={setOpen} />
    </SheetCtx.Provider>
  );
}

type Form = {
  name: string;
  branch_name: string;
  tin: string;
  modules: string[];
  member_limit: string;
  sales_agent: string;
  logo_url: string;
  manager_username: string;
  manager_password: string;
};

const EMPTY: Form = {
  name: "",
  branch_name: "",
  tin: "",
  modules: ["memberships"],
  member_limit: "200",
  sales_agent: "none",
  logo_url: "",
  manager_username: "",
  manager_password: "",
};

type FieldErrors = Record<string, string>;

function validate(f: Form): FieldErrors {
  const e: FieldErrors = {};
  if (!f.name.trim()) e.name = "Enter the gym name.";
  if (!f.branch_name.trim()) e.branch_name = "Enter the main branch name.";
  if (!/^\d{10}$/.test(f.tin)) e.tin = "TIN must be exactly 10 digits.";
  if (!(Number(f.member_limit) >= 1)) e.member_limit = "Enter a member limit of at least 1.";
  if (f.manager_username.trim() || f.manager_password) {
    if (!f.manager_username.trim()) e.manager_username = "Enter the manager's username.";
    if (f.manager_password.length < 8) e.manager_password = "Use at least 8 characters.";
  }
  return e;
}

function mapServerErrors(err: ApiError): FieldErrors {
  const out: FieldErrors = {};
  const take = (k: string, v: unknown) => {
    const msg = Array.isArray(v) ? v.join(" ") : typeof v === "string" ? v : "";
    if (msg) out[k] = msg;
  };
  for (const [k, v] of Object.entries(err.errors ?? {})) {
    if (k === "manager" && v && typeof v === "object" && !Array.isArray(v)) {
      for (const [mk, mv] of Object.entries(v as Record<string, unknown>)) take(`manager_${mk}`, mv);
    } else take(k, v);
  }
  return out;
}

function Section({ icon: Icon, title, hint, children }: { icon: typeof Building2; title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="apex-panel-surface space-y-4 rounded-xl border p-4">
      <div className="flex items-center gap-2.5">
        <span className="flex size-8 items-center justify-center rounded-lg bg-[oklch(0.28_0.04_160)] text-primary ring-1 ring-primary/35">
          <Icon className="size-4" />
        </span>
        <div>
          <h3 className="text-sm font-semibold leading-none">{title}</h3>
          {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
        </div>
      </div>
      {children}
    </section>
  );
}

function CreateTenantSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const router = useRouter();
  const { can } = useAuth();
  const [f, setF] = useState<Form>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [quote, setQuote] = useState<{ rule: PricingRule | null; loading: boolean }>({ rule: null, loading: false });

  useEffect(() => {
    if (!open || !can("agents")) return;
    let off = false;
    apiAll<Agent>("/apex/agents/")
      .then((rows) => !off && setAgents(rows.filter((a) => a.is_active)))
      .catch(() => {});
    return () => {
      off = true;
    };
  }, [open, can]);

  // Fees come from the pricing catalog: ask the backend which rule prices this combination.
  const modulesKey = f.modules.slice().sort().join(",");
  const limit = Number(f.member_limit);
  useEffect(() => {
    if (!open || !(limit >= 1)) return;
    let off = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setQuote((q) => ({ ...q, loading: true }));
    api<PricingRule>("/apex/pricing-rules/quote/", { params: { modules: modulesKey, member_limit: limit } })
      .then((rule) => !off && setQuote({ rule, loading: false }))
      .catch(() => !off && setQuote({ rule: null, loading: false }));
    return () => {
      off = true;
    };
  }, [open, modulesKey, limit]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));
  const agentOptions = [{ value: "none", label: "No sales agent" }, ...agents.map((a) => ({ value: String(a.id), label: a.name }))];

  async function submit() {
    const v = validate(f);
    setErrors(v);
    setFormError(null);
    if (Object.keys(v).length) return;
    if (!quote.rule) return setFormError("No pricing rule covers these modules and member limit. Add one in the pricing catalog first.");
    setBusy(true);
    try {
      const body: Record<string, unknown> = {
        // The gym is the tenant (its owner group); the main branch is the tenant record with its own TIN.
        new_owner_group_name: f.name.trim(),
        name: f.branch_name.trim(),
        tin: f.tin,
        modules: f.modules,
        member_limit: Number(f.member_limit),
        logo_url: f.logo_url,
      };
      if (f.sales_agent !== "none") body.sales_agent = Number(f.sales_agent);
      if (f.manager_username.trim()) body.manager = { username: f.manager_username.trim(), password: f.manager_password };
      const created = await api<Tenant>("/apex/tenants/", { method: "POST", body });
      toast.success(`${f.name.trim()} created with its main branch ${created.name}.`);
      setF(EMPTY);
      onOpenChange(false);
      router.push(`/tenants/${created.tin}`);
    } catch (e) {
      if (e instanceof ApiError && e.errors) {
        const mapped = mapServerErrors(e);
        setErrors(mapped);
        const nonField = e.errors.non_field_errors ?? e.errors.detail;
        setFormError(nonField ? (Array.isArray(nonField) ? nonField.join(" ") : String(nonField)) : Object.keys(mapped).length ? "Fix the highlighted fields." : errorText(e));
      } else setFormError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <SheetContent className="apex-sheet-scroll w-full overflow-y-auto data-[side=right]:sm:max-w-[763px]">
        <SheetHeader>
          <SheetTitle className="text-xl">Create tenant</SheetTitle>
          <SheetDescription>One branch is one tenant with its own TIN. Fees come from the pricing catalog; the owner is added later from the tenant page.</SheetDescription>
        </SheetHeader>

        <div className="space-y-4 px-4 pb-2">
          <Section icon={Building2} title="Gym" hint="Name, TIN, member limit and logo.">
            <div className="grid gap-5 md:grid-cols-[11rem_1fr]">
              <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-white/12 bg-white/3 p-4 text-center">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Gym logo</p>
                <ApexLogoUpload value={f.logo_url} onChange={(u) => set("logo_url", u)} stacked />
              </div>
              <div className="grid content-start gap-4 sm:grid-cols-2">
                <Field label="Gym name" error={errors.name} hint="The tenant. Branches are listed under it.">
                  <Input className="h-11" placeholder="e.g. Iron Works Gym" value={f.name} onChange={(e) => set("name", e.target.value)} />
                </Field>
                <Field label="Main branch name" error={errors.branch_name} hint="Can be changed later.">
                  <Input className="h-11" placeholder="e.g. Bole branch" value={f.branch_name} onChange={(e) => set("branch_name", e.target.value)} />
                </Field>
                <Field
                  label="TIN"
                  error={errors.tin ?? (f.tin && f.tin.length !== 10 ? `${f.tin.length} of 10 digits` : undefined)}
                  hint={f.tin.length === 10 ? "10 digits, looks good." : "Exactly 10 digits, unique per branch."}
                >
                  <Input className="h-11 font-mono tracking-wider" inputMode="numeric" maxLength={10} placeholder="0000000000" value={f.tin} onChange={(e) => set("tin", e.target.value.replace(/\D/g, ""))} />
                </Field>
                <Field label="Max member limit" error={errors.member_limit} hint="Active members this gym may have.">
                  <Input className="h-11" type="number" min={1} value={f.member_limit} onChange={(e) => set("member_limit", e.target.value)} />
                </Field>
              </div>
            </div>
          </Section>

          <Section icon={Layers3} title="Modules" hint="What this gym can use. Memberships is always on.">
            {errors.modules ? <p className="text-xs text-destructive">{errors.modules}</p> : null}
            <div className="grid gap-3 sm:grid-cols-2">
              {MODULES.map((m) => {
                const checked = f.modules.includes(m.key);
                return (
                  <label key={m.key} className={cn("flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-white/3 p-3.5 transition-colors hover:border-white/20", checked && "border-primary/50 bg-primary/8", m.required && "opacity-90")}>
                    <Checkbox
                      checked={checked}
                      disabled={m.required}
                      onCheckedChange={(c) => set("modules", c ? [...f.modules, m.key] : f.modules.filter((k) => k !== m.key))}
                      className="mt-0.5"
                    />
                    <span>
                      <span className="block text-sm font-medium">
                        {m.label}
                        {m.required ? <span className="ml-2 text-xs text-primary">Required</span> : null}
                      </span>
                      <span className="block text-xs text-muted-foreground">{m.description}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </Section>

          <Section icon={Tags} title="Pricing" hint="Set by the pricing catalog from the modules and member limit.">
            {quote.loading && !quote.rule ? (
              <p className="text-sm text-muted-foreground">Checking the catalog…</p>
            ) : quote.rule ? (
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-white/8 bg-white/3 p-3">
                  <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Setup fee</p>
                  <p className="mt-1 font-semibold tabular-nums">{etb(quote.rule.setup_fee)}</p>
                </div>
                <div className="rounded-lg border border-white/8 bg-white/3 p-3">
                  <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Yearly fee</p>
                  <p className="mt-1 font-semibold tabular-nums">{etb(quote.rule.yearly_fee)}</p>
                </div>
                <p className="col-span-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <CheckCircle2 className="size-3.5 text-primary" /> Rule covers up to {quote.rule.max_members} members.
                </p>
              </div>
            ) : (
              <p className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/8 px-3 py-2 text-sm">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-300" />
                No pricing rule covers these modules and member limit. Add one in the pricing catalog.
              </p>
            )}
          </Section>

          <Section icon={KeyRound} title="Sales and manager" hint="Who referred the gym, and the first branch manager login (optional).">
            <div className="grid gap-4 md:grid-cols-2">
              {can("agents") ? (
                <div className="space-y-3 rounded-xl border border-white/10 bg-white/3 p-4 md:col-span-2">
                  <div className="flex items-center gap-2">
                    <span className="flex size-7 items-center justify-center rounded-lg bg-[oklch(0.28_0.05_300)] text-[oklch(0.82_0.1_300)] ring-1 ring-[oklch(0.6_0.1_300/0.3)]">
                      <Handshake className="size-3.5" />
                    </span>
                    <div>
                      <p className="text-sm font-medium leading-none">Sales agent</p>
                      <p className="mt-1 text-xs text-muted-foreground">Credited with commission for this gym.</p>
                    </div>
                  </div>
                  <ApexFilterCombobox label="Agent" value={f.sales_agent} options={agentOptions} placeholder="Find agent…" onChange={(v) => set("sales_agent", v)} className="w-full" matchWidth />
                </div>
              ) : null}
              <div className="space-y-3 rounded-xl border border-white/10 bg-white/3 p-4 md:col-span-2">
                <div className="flex items-center gap-2">
                  <span className="flex size-7 items-center justify-center rounded-lg bg-[oklch(0.28_0.04_160)] text-primary ring-1 ring-primary/35">
                    <UserCog className="size-3.5" />
                  </span>
                  <div>
                    <p className="text-sm font-medium leading-none">Branch manager login</p>
                    <p className="mt-1 text-xs text-muted-foreground">Optional. They run the gym day to day and must change the password at first sign-in.</p>
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Manager username" error={errors.manager_username}>
                    <Input className="h-11" placeholder="e.g. mia.manager" value={f.manager_username} onChange={(e) => set("manager_username", e.target.value)} autoComplete="off" />
                  </Field>
                  <Field label="Manager password" error={errors.manager_password} hint="At least 8 characters.">
                    <Input className="h-11" type="text" placeholder="Temporary password" value={f.manager_password} onChange={(e) => set("manager_password", e.target.value)} autoComplete="off" />
                  </Field>
                </div>
              </div>
            </div>
          </Section>

          {formError ? (
            <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {formError}
            </p>
          ) : null}
        </div>

        <SheetFooter className="flex-row justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button variant="apex" onClick={submit} disabled={busy || quote.loading}>
            {busy ? "Creating..." : "Create tenant"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
