"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { fmtDateTime } from "@/lib/format";
import type { AppNotification, Page } from "@/lib/types";
import { cn } from "@/lib/utils";

const POLL_MS = 30_000;

/** Where a notification should take the operator. `data` holds ids for deep links. */
export function notificationHref(n: AppNotification): string | null {
  switch (n.kind) {
    case "new_lead":
    case "lead_assigned":
      return "/leads";
    case "feedback_received":
      return "/feedback";
    case "support_message":
    case "support_reply":
      return n.data?.thread_id ? `/support?thread=${n.data.thread_id}` : "/support";
    default:
      return null;
  }
}

export function NotificationsBell() {
  const { can } = useAuth();
  const router = useRouter();
  const allowed = can("notifications");
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AppNotification[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refreshCount = useCallback(async () => {
    try {
      const r = await api<{ unread: number }>("/notifications/unread-count/");
      setUnread(r.unread);
    } catch {
      /* the bell is best effort; the next poll retries */
    }
  }, []);

  useEffect(() => {
    if (!allowed) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refreshCount();
    const t = setInterval(() => {
      if (document.visibilityState === "visible") void refreshCount();
    }, POLL_MS);
    return () => clearInterval(t);
  }, [allowed, refreshCount]);

  async function loadItems() {
    setError(null);
    try {
      const r = await api<Page<AppNotification>>("/notifications/");
      setItems(r.results);
    } catch {
      setError("Could not load notifications.");
    }
  }

  async function markAll() {
    try {
      await api("/notifications/read-all/", { method: "POST" });
      setItems((cur) => cur?.map((n) => ({ ...n, is_read: true })) ?? cur);
      setUnread(0);
    } catch {
      setError("Could not mark them as read.");
    }
  }

  async function openItem(n: AppNotification) {
    setOpen(false);
    if (!n.is_read) {
      setItems((cur) => cur?.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)) ?? cur);
      setUnread((u) => Math.max(0, u - 1));
      api(`/notifications/${n.id}/read/`, { method: "POST" }).catch(() => void refreshCount());
    }
    const href = notificationHref(n);
    if (href) router.push(href);
  }

  if (!allowed) return null;

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) void loadItems();
      }}
    >
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"} className="relative">
          <Bell className="size-4" />
          {unread > 0 ? (
            <span className="absolute -right-0.5 -top-0.5 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-4 text-primary-foreground">
              {unread > 99 ? "99+" : unread}
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-96 p-0">
        <div className="flex items-center justify-between border-b px-3 py-2">
          <p className="font-display text-base font-semibold">Notifications</p>
          <Button size="sm" variant="ghost" onClick={markAll} disabled={!unread}>
            <CheckCheck className="size-3.5" /> Mark all read
          </Button>
        </div>
        <div className="max-h-96 overflow-y-auto">
          {error ? <p className="p-4 text-sm text-destructive">{error}</p> : null}
          {!error && items === null ? <p className="p-4 text-sm text-muted-foreground">Loading...</p> : null}
          {!error && items?.length === 0 ? <p className="p-6 text-center text-sm text-muted-foreground">You are all caught up.</p> : null}
          <ul className="divide-y">
            {(items ?? []).map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => openItem(n)}
                  className={cn("flex w-full gap-2 px-3 py-2.5 text-left hover:bg-muted/60", !n.is_read && "bg-primary/5")}
                >
                  <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.is_read ? "bg-transparent" : "bg-primary")} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{n.title}</span>
                    {n.body ? <span className="line-clamp-2 text-xs text-muted-foreground">{n.body}</span> : null}
                    <span className="mt-0.5 block text-[11px] text-muted-foreground">{fmtDateTime(n.created_at)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </PopoverContent>
    </Popover>
  );
}
