"use client";

import { useState } from "react";
import { toast } from "sonner";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, errorText } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Field } from "./common";

/** Shown instead of the console while `must_change_password` is true. */
export function ChangePasswordForm({ forced }: { forced?: boolean }) {
  const { reload, logout } = useAuth();
  const [oldPw, setOldPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (newPw.length < 8) return setError("Use a new password of at least 8 characters.");
    if (newPw !== confirm) return setError("The two new passwords do not match.");
    setBusy(true);
    try {
      await api("/auth/change-password/", {
        method: "POST",
        body: { old_password: oldPw, new_password: newPw },
      });
      toast.success("Password changed.");
      await reload();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-xl border bg-card p-6">
        <div className="flex items-center gap-2">
          <KeyRound className="size-5 text-primary" />
          <h1 className="font-display text-2xl font-semibold">Change your password</h1>
        </div>
        {forced ? (
          <p className="text-sm text-muted-foreground">
            You must set a new password before using the console.
          </p>
        ) : null}
        <Field label="Current password">
          <Input type="password" value={oldPw} onChange={(e) => setOldPw(e.target.value)} autoComplete="current-password" required />
        </Field>
        <Field label="New password">
          <Input type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} autoComplete="new-password" required />
        </Field>
        <Field label="Confirm new password">
          <Input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" required />
        </Field>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <div className="flex gap-2">
          <Button type="submit" disabled={busy} className="flex-1">
            {busy ? "Saving..." : "Save password"}
          </Button>
          <Button type="button" variant="outline" onClick={logout}>
            Sign out
          </Button>
        </div>
      </form>
    </div>
  );
}
