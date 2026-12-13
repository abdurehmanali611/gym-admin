"use client";

import { useState, type ReactNode } from "react";
import { AlertCircle, Inbox, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { errorText } from "@/lib/api";
import { ApexPageHeader } from "@/components/apex/layout/ApexPageHeader";
import { ApexEmptyState } from "@/components/apex/layout/ApexEmptyState";
import { ApexErrorAlert } from "@/components/apex/layout/ApexErrorAlert";
import { ApexTableSkeleton } from "@/components/apex/layout/ApexTableSkeleton";
import { cn } from "@/lib/utils";
import { titleCase } from "@/lib/format";

export function PageHeader({
  title,
  description,
  actions,
  breadcrumbs,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  eyebrow?: string;
  breadcrumbs?: { label: string; href?: string }[];
}) {
  return <ApexPageHeader title={title} description={description} actions={actions} breadcrumbs={breadcrumbs} className="mb-8" />;
}

export type Accent = "teal" | "amber" | "violet" | "sky" | "rose" | "slate";

const ACCENT_TILE: Record<Accent, string> = {
  teal: "bg-[oklch(0.28_0.04_160)] text-primary ring-1 ring-primary/35",
  amber: "bg-[oklch(0.3_0.04_85)] text-[oklch(0.88_0.08_85)] ring-1 ring-[oklch(0.65_0.08_85/0.35)]",
  violet: "bg-[oklch(0.28_0.05_300)] text-[oklch(0.82_0.1_300)] ring-1 ring-[oklch(0.6_0.1_300/0.3)]",
  sky: "bg-[oklch(0.28_0.04_195)] text-[oklch(0.85_0.06_195)] ring-1 ring-[oklch(0.55_0.1_195/0.3)]",
  rose: "bg-[oklch(0.28_0.06_25)] text-[oklch(0.78_0.14_25)] ring-1 ring-[oklch(0.6_0.14_25/0.35)]",
  slate: "bg-white/6 text-muted-foreground ring-1 ring-white/10",
};

const ACCENT_VALUE: Record<Accent, string> = {
  teal: "text-primary",
  amber: "text-[oklch(0.88_0.08_85)]",
  violet: "text-[oklch(0.82_0.1_300)]",
  sky: "text-[oklch(0.85_0.06_195)]",
  rose: "text-[oklch(0.78_0.14_25)]",
  slate: "text-foreground",
};

const ACCENT_BAR: Record<Accent, string> = {
  teal: "apex-stat-topbar-teal",
  amber: "apex-stat-topbar-gold",
  violet: "apex-stat-topbar-violet",
  sky: "apex-stat-topbar-sky",
  rose: "apex-stat-topbar-danger",
  slate: "apex-stat-topbar-slate",
};

const ACCENT_EDGE: Record<Accent, string> = {
  teal: "apex-stat-accent-teal",
  amber: "apex-stat-accent-gold",
  violet: "apex-stat-accent-violet",
  sky: "apex-stat-accent-sky",
  rose: "apex-stat-accent-danger",
  slate: "apex-stat-accent-slate",
};

export function IconTile({ icon: Icon, accent = "teal", size = "md" }: { icon: LucideIcon; accent?: Accent; size?: "sm" | "md" }) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center",
        size === "sm" ? "size-8 rounded-lg" : "size-12 rounded-xl",
        ACCENT_TILE[accent],
      )}
    >
      <Icon className={size === "sm" ? "size-4" : "size-5"} />
    </span>
  );
}

export function Panel({
  title,
  children,
  className,
  actions,
  icon,
  accent = "teal",
}: {
  title?: string;
  children: ReactNode;
  className?: string;
  actions?: ReactNode;
  icon?: LucideIcon;
  accent?: Accent;
}) {
  return (
    <section className={cn("apex-panel-surface apex-chart-card min-w-0 overflow-hidden rounded-xl border-2", className)}>
      {title || actions ? (
        <div className="flex items-center justify-between gap-3 border-b border-white/6 px-4 py-4 sm:px-6">
          {title ? (
            <h2 className="flex items-center gap-2.5 text-base font-semibold">
              {icon ? <IconTile icon={icon} accent={accent} size="sm" /> : null}
              {title}
            </h2>
          ) : (
            <span />
          )}
          {actions}
        </div>
      ) : null}
      <div className="p-4 sm:p-6">{children}</div>
    </section>
  );
}

const TONE_ACCENT = { default: "teal", warn: "amber", bad: "rose", good: "teal" } as const;

export function StatCard({
  label,
  value,
  hint,
  tone = "default",
  icon: Icon,
  accent,
  footer,
  valueClassName,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: "default" | "warn" | "bad" | "good";
  icon?: LucideIcon;
  accent?: Accent;
  /** Extra content under the hint, for example a progress bar. */
  footer?: ReactNode;
  valueClassName?: string;
}) {
  const acc = accent ?? TONE_ACCENT[tone];
  return (
    <div
      className={cn(
        "apex-stat-card apex-stat-stagger apex-panel-surface apex-stat-card-interactive h-full overflow-hidden rounded-xl border-2 p-0",
        ACCENT_EDGE[acc],
      )}
    >
      <div className={cn("h-1 w-full", ACCENT_BAR[acc])} />
      <div className="flex items-start gap-4 p-5">
        {Icon ? <IconTile icon={Icon} accent={acc} /> : null}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <div className={cn("mt-0.5 text-3xl font-bold tabular-nums tracking-tight", ACCENT_VALUE[acc], valueClassName)}>{value}</div>
          {hint ? <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p> : null}
          {footer ? <div className="mt-3">{footer}</div> : null}
        </div>
      </div>
    </div>
  );
}

const GOOD = "bg-emerald-500/15 text-emerald-200/90 ring-1 ring-emerald-500/25";
const GOLD = "bg-[oklch(0.55_0.04_85/0.12)] text-[oklch(0.86_0.03_85)] ring-1 ring-[oklch(0.62_0.04_85/0.22)]";
const INFO = "bg-[oklch(0.5_0.035_220/0.12)] text-[oklch(0.84_0.025_220)] ring-1 ring-[oklch(0.55_0.04_220/0.2)]";
const BAD = "bg-[oklch(0.5_0.05_25/0.12)] text-[oklch(0.82_0.03_25)] ring-1 ring-[oklch(0.55_0.05_25/0.22)]";
const PLAN = "bg-[oklch(0.5_0.06_300/0.14)] text-[oklch(0.84_0.05_300)] ring-1 ring-[oklch(0.55_0.06_300/0.24)]";
const MUTE = "bg-slate-500/15 text-slate-300 ring-1 ring-slate-500/22";

const STATUS_STYLE: Record<string, string> = {
  active: GOOD,
  approved: GOOD,
  paid: GOOD,
  won: GOOD,
  done: GOOD,
  pending: GOLD,
  submitted: GOLD,
  due: GOLD,
  new: GOLD,
  open: GOLD,
  overdue: BAD,
  locked: BAD,
  rejected: BAD,
  contacted: INFO,
  reviewed: INFO,
  planned: PLAN,
  suspended: MUTE,
  lost: MUTE,
  dismissed: MUTE,
  closed: MUTE,
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge variant="outline" className={cn("gap-1.5 border-transparent font-medium", STATUS_STYLE[status] ?? "bg-muted text-muted-foreground")}>
      <span className="size-1.5 rounded-full bg-current opacity-80" aria-hidden />
      {titleCase(status)}
    </Badge>
  );
}

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-3">
      <ApexErrorAlert message={message} className="flex-1" />
      {onRetry ? (
        <Button size="sm" variant="outline" onClick={onRetry}>
          Retry
        </Button>
      ) : null}
    </div>
  );
}

export function EmptyState({
  title,
  hint,
  icon = Inbox,
  action,
}: {
  title: string;
  hint?: string;
  icon?: LucideIcon;
  action?: ReactNode;
}) {
  return (
    <div className="apex-panel-surface overflow-hidden rounded-xl border-2">
      <ApexEmptyState icon={icon} title={title} description={hint} action={action} />
    </div>
  );
}

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="apex-panel-surface overflow-hidden rounded-xl border-2">
      <ApexTableSkeleton rows={rows} cols={5} />
    </div>
  );
}

/** Table frame in the console surface style (tinted header, hairline rows, soft hover). */
export const tableFrameClass = "apex-panel-surface apex-table-wrap overflow-x-auto rounded-xl border-2 [&_td]:py-3 [&_th]:h-11";

export function TableFrame({ children }: { children: ReactNode }) {
  return <div className={tableFrameClass}>{children}</div>;
}

export function FilterTabs<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    <div role="tablist" className="apex-tabs-list inline-flex h-auto flex-wrap items-center justify-start gap-1 rounded-lg p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          data-state={value === o.value ? "active" : "inactive"}
          onClick={() => onChange(o.value)}
          className="apex-tabs-trigger inline-flex items-center justify-center rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-all"
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** A confirm dialog that collects a free-text reason or note, then runs `onConfirm`. */
export function ReasonDialog({
  open,
  onOpenChange,
  title,
  description,
  label = "Reason",
  required = false,
  confirmLabel,
  destructive,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description?: string;
  label?: string;
  required?: boolean;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: (reason: string) => Promise<void>;
}) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    try {
      await onConfirm(reason.trim());
      setReason("");
      onOpenChange(false);
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        <div className="space-y-1.5">
          <label className="text-sm font-medium">
            {label}
            {required ? "" : " (optional)"}
          </label>
          <Textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={240} rows={3} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button
            variant={destructive ? "destructive" : "default"}
            disabled={busy || (required && !reason.trim())}
            onClick={submit}
          >
            {busy ? "Working..." : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium">{label}</label>
      {children}
      {hint && !error ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      {error ? (
        <p role="alert" className="flex items-center gap-1 text-xs text-destructive">
          <AlertCircle className="size-3 shrink-0" /> {error}
        </p>
      ) : null}
    </div>
  );
}

/** A plain styled <select>, used where a full combobox would be overkill. */
export function NativeSelect({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn("h-9 w-full rounded-lg border bg-black/20 px-2.5 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:opacity-50", className)}
      {...props}
    >
      {children}
    </select>
  );
}
