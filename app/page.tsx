"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Image from "next/image";
import { ApexLogo } from "@/components/apex/ApexLogo";
import { Loader2 } from "lucide-react";
import { ApiError } from "@/lib/api";
import { RoleNotAllowedError, useAuth } from "@/lib/auth";

const fieldClass = "h-12 w-full border-border/60 bg-background/80 focus-visible:ring-primary/45";

export default function LoginPage() {
  const { login, status } = useAuth();
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (status === "ready") router.replace("/dashboard");
  }, [status, router]);

  useEffect(() => {
    if (!error) return;
    const t = window.setTimeout(() => setError(null), 5000);
    return () => window.clearTimeout(t);
  }, [error]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(username.trim(), password);
      toast.success("Welcome back");
      router.replace("/dashboard");
    } catch (err) {
      const msg =
        err instanceof RoleNotAllowedError
          ? err.message
          : err instanceof ApiError && err.status === 401
            ? "Wrong username or password."
            : err instanceof Error
              ? err.message
              : "Sign in failed.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-svh flex-col lg:h-svh lg:flex-row lg:overflow-hidden">
      <section className="apex-login-hero relative flex flex-1 flex-col justify-between overflow-hidden p-8 text-white lg:max-w-[50%] lg:px-12 lg:pb-6 lg:pt-9">
        <div className="relative z-10 mx-auto w-full max-w-[17rem] overflow-hidden rounded-full bg-white px-7 py-2 shadow-[0_10px_40px_-10px_rgb(0_0_0/0.5)] ring-1 ring-white/30">
          <Image src="/assets/aurafit-logo.png" alt="AuraFit Gym Management System" width={1687} height={562} priority className="h-auto w-full" />
        </div>

        <div className="relative z-10 mt-6 max-w-lg space-y-3 lg:mt-0">
          <p className="inline-flex items-center rounded-full border border-white/18 bg-white/8 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/85 backdrop-blur-sm">
            Operations console
          </p>
          <h1 className="text-pretty text-3xl font-bold leading-[1.15] tracking-tight text-white sm:text-[2.1rem]">
            Manage every gym from one colorful, focused command center
          </h1>
          <p className="text-pretty text-base leading-relaxed text-white/82">
            Approve setup and yearly payments, chat with gyms, and monitor access — a warm, precise workspace built for daily
            operations.
          </p>
        </div>

        <p className="relative z-10 mt-4 text-xs text-white/50 lg:mt-0">Authorized Apex operations only</p>
      </section>

      <section className="flex flex-1 items-center justify-center bg-muted/30 p-6 sm:p-10 lg:overflow-y-auto lg:pb-4 lg:pt-8 dark:bg-[oklch(0.14_0.02_265)]">
        <div className="w-full max-w-md animate-in fade-in slide-in-from-bottom-4 duration-500 fill-mode-both">
          <div className="w-full max-w-md space-y-6">
            <div className="space-y-1 lg:hidden">
              <p className="text-sm font-medium text-muted-foreground">Apex · AuraFit</p>
              <h2 className="apex-gradient-text text-2xl font-bold tracking-tight">Sign in</h2>
            </div>
            <Card className="apex-glass-card overflow-hidden border-border/50 bg-card/95 shadow-2xl backdrop-blur-md">
              <div className="h-1 w-full bg-linear-to-r from-primary via-[oklch(0.72_0.08_85)] to-[oklch(0.68_0.12_300)]" />
              <div className="h-px w-full bg-linear-to-r from-transparent via-primary/40 to-transparent" />
              <CardHeader className="space-y-1 pb-2 pt-5">
                <CardTitle className="hidden text-xl font-semibold lg:block">
                  <span className="apex-gradient-text">Sign in</span>
                </CardTitle>
                <CardDescription>Apex operations credential. Platform admins and sales agents only.</CardDescription>
              </CardHeader>
              <CardContent className="pb-6 pt-3">
                <form className="space-y-5" onSubmit={submit}>
                  <div className="flex flex-col items-center gap-4 border-b border-border/40 pb-5 sm:flex-row sm:gap-5">
                    <ApexLogo size={64} priority className="drop-shadow-[0_0_20px_oklch(0.55_0.04_85/0.25)]" />
                    <p className="text-center text-sm text-muted-foreground sm:text-left">Apex Solution — operations & monitoring</p>
                  </div>
                  <div className="flex w-full flex-col gap-5">
                    <div className="w-full space-y-2">
                      <Label htmlFor="username">Username</Label>
                      <Input
                        id="username"
                        className={fieldClass}
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        autoComplete="username"
                        placeholder="Your username"
                        required
                        autoFocus
                      />
                    </div>
                    <div className="w-full space-y-2">
                      <Label htmlFor="password">Password</Label>
                      <Input
                        id="password"
                        type="password"
                        className={fieldClass}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete="current-password"
                        placeholder="Your admin password"
                        required
                      />
                    </div>
                    {error ? (
                      <div role="alert" className="w-full rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive">
                        {error}
                      </div>
                    ) : null}
                    <Button type="submit" variant="apex" size="lg" className="h-12 w-full" disabled={loading}>
                      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                      Continue to dashboard
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}
