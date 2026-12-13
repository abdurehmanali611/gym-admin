"use client";

import { useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, ArrowRight, Copy, KeyRound, Loader2, UserCircle2, UserPlus, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PhoneInput } from "@/components/phone-input";
import { ApexInfoBanner } from "@/components/apex/layout/ApexInfoBanner";
import { ApexTenantTabShell } from "@/components/apex/tenant/ApexTenantTabShell";
import { api, errorText } from "@/lib/api";
import { fmtDate } from "@/lib/format";
import type { OwnerRow } from "@/lib/types";
import { cn } from "@/lib/utils";

type Props = {
  tenantId: number;
  gymName: string;
  owners: OwnerRow[];
  /** false when the signed-in apex user cannot see owner logins. */
  canView: boolean;
  canEdit: boolean;
  onChanged: () => void;
};

const EMPTY = { username: "", password: "", first_name: "", last_name: "", phone: "" };

export function ApexPortfolioOwnerPanel({ tenantId, gymName, owners, canView, canEdit, onChanged }: Props) {
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [resetting, setResetting] = useState<number | null>(null);
  const [issued, setIssued] = useState<{ username: string; password: string } | null>(null);
  const set = (k: keyof typeof EMPTY, v: string) => setForm((p) => ({ ...p, [k]: v }));
  const canCreate = form.username.trim().length > 0 && form.password.length >= 8;

  async function create() {
    if (!canCreate) {
      toast.error("Enter a username and a password of at least 8 characters.");
      return;
    }
    setBusy(true);
    try {
      await api(`/apex/tenants/${tenantId}/owner/`, {
        method: "POST",
        body: { username: form.username.trim(), password: form.password, first_name: form.first_name.trim(), last_name: form.last_name.trim(), phone: form.phone },
      });
      toast.success("Owner login created. They must change the password at first sign-in.");
      setForm(EMPTY);
      onChanged();
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  async function reset(o: OwnerRow) {
    setResetting(o.id);
    try {
      const r = await api<{ username: string; temporary_password: string }>(`/apex/owners/${o.id}/reset-password/`, { method: "POST" });
      setIssued({ username: r.username, password: r.temporary_password });
      onChanged();
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setResetting(null);
    }
  }

  return (
    <ApexTenantTabShell
      title="Portfolio owner"
      description="Owner logins sign in to gym-owner and manage every branch of this gym. They are separate from branch manager logins."
      icon={UserCircle2}
      tone="slate"
      actions={<Badge variant="outline">{owners.length} owner{owners.length === 1 ? "" : "s"}</Badge>}
    >
      <div className="space-y-6">
        <section className="space-y-3 rounded-xl border border-white/8 bg-white/3 p-4">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[oklch(0.75_0.04_85)]" />
            <h3 className="text-sm font-semibold">Linked owners</h3>
          </div>
          {!canView ? (
            <p className="text-sm text-muted-foreground">Owner logins are visible to platform admins only.</p>
          ) : owners.length === 0 ? (
            <ApexInfoBanner icon={AlertTriangle}>No owner login is linked to {gymName} yet. Create one below.</ApexInfoBanner>
          ) : (
            <ul className="space-y-2">
              {owners.map((o) => (
                <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/8 bg-black/15 px-3.5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {o.username} <span className="font-normal text-muted-foreground">{o.name}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {o.is_active ? "Enabled" : "Disabled"}
                      {o.must_change_password ? " · password change pending" : ""}
                      {o.last_login ? ` · last sign-in ${fmtDate(o.last_login)}` : " · never signed in"}
                    </p>
                  </div>
                  {canEdit ? (
                    <Button size="sm" variant="outline" className="apex-row-action gap-1.5" disabled={resetting === o.id} onClick={() => reset(o)}>
                      <KeyRound className="h-3.5 w-3.5" />
                      {resetting === o.id ? "Resetting…" : "Reset password"}
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
          {issued ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[oklch(0.72_0.12_75/0.3)] bg-[oklch(0.55_0.08_75/0.08)] px-4 py-3">
              <p className="text-sm">
                Temporary password for <span className="font-medium">{issued.username}</span>: <span className="font-mono">{issued.password}</span>
                <span className="block text-xs text-muted-foreground">Shown once. The owner must change it at the next sign-in.</span>
              </p>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-1.5"
                  onClick={() => {
                    void navigator.clipboard?.writeText(issued.password);
                    toast.success("Copied");
                  }}
                >
                  <Copy className="h-3.5 w-3.5" /> Copy
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setIssued(null)}>
                  Dismiss
                </Button>
              </div>
            </div>
          ) : null}
        </section>

        {canEdit ? (
          <section className="space-y-4 rounded-2xl border border-white/8 bg-white/3 p-4 sm:p-5">
            <div className="flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-[oklch(0.72_0.08_195)]" />
              <h3 className="text-sm font-semibold">Create new portfolio owner</h3>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="po-username">Username</Label>
                <Input id="po-username" value={form.username} onChange={(e) => set("username", e.target.value)} autoComplete="off" className="h-11" placeholder="owner.login" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="po-password">Temporary password</Label>
                <Input id="po-password" type="password" value={form.password} onChange={(e) => set("password", e.target.value)} autoComplete="new-password" className="h-11" placeholder="At least 8 characters" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="po-first">First name</Label>
                <Input id="po-first" value={form.first_name} onChange={(e) => set("first_name", e.target.value)} className="h-11" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="po-last">Last name</Label>
                <Input id="po-last" value={form.last_name} onChange={(e) => set("last_name", e.target.value)} className="h-11" />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>Phone (optional)</Label>
                <PhoneInput defaultCountry="ET" international value={form.phone} onChange={(v) => set("phone", v ?? "")} placeholder="Enter phone number" />
              </div>
            </div>

            <div className="relative overflow-hidden rounded-2xl border border-[oklch(0.62_0.1_195/0.28)] bg-linear-to-br from-[oklch(0.28_0.04_195/0.35)] via-[oklch(0.22_0.03_265/0.5)] to-[oklch(0.32_0.05_85/0.22)] p-4 sm:p-5">
              <div className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-[oklch(0.62_0.1_195/0.2)] blur-2xl" />
              <div className="pointer-events-none absolute -bottom-10 left-8 h-24 w-24 rounded-full bg-[oklch(0.72_0.08_85/0.16)] blur-2xl" />
              <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-semibold text-foreground">Ready to create & link</p>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {canCreate ? (
                      <>
                        Creates <span className="font-medium text-foreground/90">{form.username.trim()}</span> and links them to {gymName} in one step.
                      </>
                    ) : (
                      <>Enter a username and a password with at least 8 characters to enable create & link.</>
                    )}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="apex"
                  size="lg"
                  disabled={busy || !canCreate}
                  onClick={create}
                  className={cn(
                    "relative h-12 min-w-54 shrink-0 gap-2.5 rounded-xl px-5",
                    "shadow-[0_12px_28px_-12px_oklch(0.55_0.1_195/0.65)] ring-1 ring-[oklch(0.72_0.08_85/0.35)]",
                    "transition-all duration-200 hover:shadow-[0_16px_32px_-10px_oklch(0.55_0.1_195/0.75)] hover:brightness-110",
                    canCreate && !busy && "animate-[apex-cta-glow_2.8s_ease-in-out_infinite]",
                  )}
                >
                  {busy ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Creating…
                    </>
                  ) : (
                    <>
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-black/15 ring-1 ring-black/10">
                        <UserPlus className="h-3.5 w-3.5" />
                      </span>
                      Create & link owner
                      <ArrowRight className="h-4 w-4 opacity-80" />
                    </>
                  )}
                </Button>
              </div>
            </div>
          </section>
        ) : null}
      </div>
    </ApexTenantTabShell>
  );
}
