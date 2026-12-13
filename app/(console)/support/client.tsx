"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { ArrowUpRight, Building2, ChevronRight, LifeBuoy, Loader2, MessageCircle, MessagesSquare, Send } from "lucide-react";
import { HoverCard } from "radix-ui";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { api, apiAll, errorText } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { etb, fmtDateTime } from "@/lib/format";
import type { Page, SupportMessage, SupportThread, Tenant } from "@/lib/types";
import { useLoad } from "@/lib/use-load";
import { cn } from "@/lib/utils";
import { StatusBadge } from "@/components/console/common";
import { ApexDataTable } from "@/components/apex/layout/ApexDataTable";
import { ApexEmptyState } from "@/components/apex/layout/ApexEmptyState";
import { ApexErrorAlert } from "@/components/apex/layout/ApexErrorAlert";
import { ApexPageHeader } from "@/components/apex/layout/ApexPageHeader";
import { ApexPanel } from "@/components/apex/layout/ApexPanel";
import { ApexResultCount } from "@/components/apex/layout/ApexFilterTabs";
import { ApexSearchInput } from "@/components/apex/layout/ApexSearchInput";
import { ApexTableSkeleton } from "@/components/apex/layout/ApexTableSkeleton";
import { ApexPageLoader } from "@/components/apex/ApexPageLoader";
import { ApexBroadcastChatDialog, ApexStartChatDialog } from "@/components/apex/feedback/ApexChatDialogs";
import { AttachButton, AttachmentTray, MessageImages, useAttachments } from "@/components/apex/feedback/ChatImages";

const unreadCount = (t: SupportThread) => (typeof t.unread === "number" ? t.unread : t.unread ? 1 : 0);

function formatDateLabel(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

function relativeTime(value: string | null | undefined) {
  if (!value) return "—";
  const ms = Date.now() - new Date(value).getTime();
  if (Number.isNaN(ms)) return "—";
  const mins = Math.floor(ms / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

/* ------------------------------------------------------------------ directory */

type DirRow = { key: string; name: string; tin: string; group?: string; logo: string; thread: SupportThread | null; unread: number };
type DirFilter = "all" | "needs_reply" | "open" | "closed" | "no_chat";

function ChatStatusPill({ thread }: { thread: SupportThread | null }) {
  if (!thread) {
    return (
      <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-semibold text-muted-foreground">
        <span className="h-1.5 w-1.5 rounded-full bg-white/35" />
        No chat
      </span>
    );
  }
  if (thread.status === "closed") {
    return (
      <span className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/4 px-2.5 py-1 text-xs font-semibold text-muted-foreground">
        <span className="h-1.5 w-1.5 rounded-full bg-white/40" />
        Closed
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-200">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_0_3px_rgba(74,222,128,0.14)]" />
      Open
    </span>
  );
}

function GymAvatar({ logo, emphasize }: { logo?: string; emphasize?: boolean }) {
  return (
    <div
      className={cn(
        "relative mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border",
        emphasize ? "border-[oklch(0.68_0.05_85/0.28)] bg-[oklch(0.68_0.05_85/0.12)]" : "border-white/10 bg-white/5",
      )}
      aria-hidden
    >
      {logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} alt="" className="h-full w-full object-cover" />
      ) : (
        <Building2 className={cn("h-4 w-4", emphasize ? "text-[oklch(0.88_0.05_85)]" : "text-muted-foreground")} />
      )}
    </div>
  );
}

/** Last message cell: hover for a preview, click for the full message and a way into the chat. */
function ConversationTrigger({ row }: { row: DirRow }) {
  const [sheet, setSheet] = useState(false);
  const t = row.thread!;
  const msg = t.last_message!;
  const from = msg.side === "tenant" ? "Gym" : "You";
  return (
    <>
      <HoverCard.Root openDelay={220} closeDelay={120}>
        <HoverCard.Trigger asChild>
          <button
            type="button"
            onClick={() => setSheet(true)}
            aria-label={`Preview last message for ${row.name}`}
            className="group/detail max-w-[16rem] cursor-pointer rounded-md text-left outline-none transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring/40 sm:max-w-[20rem]"
          >
            <span className="inline-flex max-w-full items-start gap-1">
              <span className="min-w-0 flex-1 space-y-1">
                <span className="flex items-center gap-2">
                  <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">{from}</span>
                  {row.unread > 0 ? (
                    <span className="inline-flex items-center rounded-full border border-amber-500/25 bg-amber-500/12 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-amber-100">
                      {row.unread} unread
                    </span>
                  ) : null}
                </span>
                <span className="block truncate text-sm leading-snug text-foreground/90">{msg.body}</span>
              </span>
              <ChevronRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover/detail:opacity-70" />
            </span>
          </button>
        </HoverCard.Trigger>
        <HoverCard.Portal>
          <HoverCard.Content side="bottom" align="start" sideOffset={6} collisionPadding={12} className="apex-panel-surface z-50 w-[min(100vw-2rem,26rem)] space-y-3 rounded-xl border-2 p-4 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="space-y-1">
              <p className="text-sm font-semibold wrap-break-word">{row.name}</p>
              <p className="text-[11px] text-muted-foreground">
                Last message · {from}
                {msg.created_at ? ` · ${fmtDateTime(msg.created_at)}` : ""}
              </p>
            </div>
            <p className="max-h-40 overflow-y-auto whitespace-pre-wrap rounded-lg bg-white/4 p-3 text-sm leading-relaxed">{msg.body}</p>
            <Button size="sm" variant="outline" className="w-full" onClick={() => setSheet(true)}>
              Open detail
            </Button>
          </HoverCard.Content>
        </HoverCard.Portal>
      </HoverCard.Root>

      <Sheet open={sheet} onOpenChange={setSheet}>
        <SheetContent className="apex-sheet-scroll w-full overflow-y-auto data-[side=right]:sm:max-w-lg">
          <SheetHeader className="space-y-1 border-b border-white/8 pb-4">
            <SheetTitle>{row.name}</SheetTitle>
            <SheetDescription>
              {t.subject} · opened by {t.opened_by_name ?? "unknown"}
            </SheetDescription>
          </SheetHeader>
          <div className="space-y-4 px-4 pb-4">
            <div className="flex flex-wrap items-center gap-2">
              <ChatStatusPill thread={t} />
              {row.unread > 0 ? <Badge variant="warning">{row.unread} unread</Badge> : null}
            </div>
            <div className="space-y-1.5">
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Last message · {from}
                {msg.created_at ? ` · ${fmtDateTime(msg.created_at)}` : ""}
              </p>
              <p className="whitespace-pre-wrap rounded-xl border border-white/10 bg-white/3 p-3 text-sm leading-relaxed">{msg.body}</p>
            </div>
            <Button asChild variant="apex" className="w-full">
              <Link href={`/support?thread=${t.id}`}>
                Open chat
                <ArrowUpRight className="ml-1.5 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

function DirectoryTable({ rows }: { rows: DirRow[] }) {
  const [filter, setFilter] = useState<DirFilter>("all");
  const snapshot = useMemo(
    () => ({
      needsReply: rows.filter((r) => r.unread > 0).length,
      open: rows.filter((r) => r.thread?.status === "open").length,
      noChat: rows.filter((r) => !r.thread).length,
    }),
    [rows],
  );
  const tabItems = useMemo(
    () => [
      { value: "all" as const, label: "All", count: rows.length },
      { value: "needs_reply" as const, label: "Needs reply", count: snapshot.needsReply },
      { value: "open" as const, label: "Open", count: snapshot.open },
      { value: "closed" as const, label: "Closed", count: rows.filter((r) => r.thread?.status === "closed").length },
      { value: "no_chat" as const, label: "No chat", count: snapshot.noChat },
    ],
    [rows, snapshot],
  );
  const filtered = useMemo(() => {
    switch (filter) {
      case "needs_reply":
        return rows.filter((r) => r.unread > 0);
      case "open":
        return rows.filter((r) => r.thread?.status === "open");
      case "closed":
        return rows.filter((r) => r.thread?.status === "closed");
      case "no_chat":
        return rows.filter((r) => !r.thread);
      default:
        return rows;
    }
  }, [filter, rows]);

  const columns = useMemo<ColumnDef<DirRow>[]>(
    () => [
      {
        id: "gym",
        header: "Gym",
        meta: { label: "Gym" },
        accessorFn: (r) => `${r.name} ${r.tin} ${r.group ?? ""}`,
        cell: ({ row }) => (
          <div className="flex items-start gap-3">
            <GymAvatar logo={row.original.logo} emphasize={row.original.unread > 0} />
            <div className="min-w-0 space-y-0.5">
              {row.original.tin ? (
                <Link href={`/tenants/${row.original.tin}`} className="block truncate font-medium tracking-tight transition-colors hover:text-[oklch(0.86_0.05_85)]">
                  {row.original.name}
                </Link>
              ) : (
                <span className="block truncate font-medium">{row.original.name}</span>
              )}
              <p className="font-mono text-[11px] tracking-wide text-muted-foreground">
                {row.original.tin || "—"}
                {row.original.group && row.original.group !== row.original.name ? <span className="font-sans"> · {row.original.group}</span> : null}
              </p>
            </div>
          </div>
        ),
      },
      {
        id: "status",
        header: "Status",
        meta: { label: "Status", className: "whitespace-nowrap", headerClassName: "whitespace-nowrap" },
        accessorFn: (r) => r.thread?.status ?? "no chat",
        cell: ({ row }) => <ChatStatusPill thread={row.original.thread} />,
      },
      {
        id: "conversation",
        header: "Conversation",
        meta: { label: "Conversation", className: "max-w-[20rem]", headerClassName: "max-w-[20rem]" },
        accessorFn: (r) => `${r.thread?.subject ?? ""} ${r.thread?.last_message?.body ?? ""}`,
        cell: ({ row }) =>
          row.original.thread?.last_message ? <ConversationTrigger row={row.original} /> : <span className="text-sm text-muted-foreground/80">No messages yet</span>,
      },
      {
        id: "activity",
        header: "Activity",
        meta: { label: "Activity", className: "whitespace-nowrap", headerClassName: "whitespace-nowrap" },
        accessorFn: (r) => r.thread?.last_message_at ?? "",
        cell: ({ row }) => (
          <span className="text-sm tabular-nums text-muted-foreground" title={row.original.thread?.last_message_at ? fmtDateTime(row.original.thread.last_message_at) : undefined}>
            {relativeTime(row.original.thread?.last_message_at)}
          </span>
        ),
      },
      {
        id: "open",
        header: () => <div className="text-right">Action</div>,
        enableSorting: false,
        enableHiding: false,
        meta: { className: "whitespace-nowrap", headerClassName: "whitespace-nowrap" },
        cell: ({ row }) =>
          row.original.thread ? (
            <div className="flex justify-end">
              <Button asChild size="sm" variant={row.original.unread > 0 ? "apex" : "outline"} className="apex-row-action h-9 gap-1.5 rounded-xl px-3">
                <Link href={`/support?thread=${row.original.thread.id}`}>
                  Open
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-80" />
                </Link>
              </Button>
            </div>
          ) : (
            <div className="text-right text-xs text-muted-foreground">Waiting for the gym to write</div>
          ),
      },
    ],
    [],
  );

  return (
    <div className="space-y-5 py-5">
      <Tabs value={filter} onValueChange={(v) => setFilter(v as DirFilter)} className="w-full">
        <TabsList className="h-auto w-full flex-wrap justify-start gap-2.5 rounded-none border-0 bg-transparent p-0 px-4 shadow-none sm:px-5">
          {tabItems.map((tab) => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              className="apex-tabs-trigger h-11 flex-none gap-2 rounded-xl border border-white/8 bg-white/3 px-3.5 py-2 text-left leading-none shadow-sm transition-all duration-150 hover:border-white/12 hover:bg-white/4.5 data-[state=active]:border-[oklch(0.68_0.05_85/0.28)] data-[state=active]:bg-[oklch(0.24_0.014_265)] data-[state=active]:text-foreground data-[state=active]:shadow-[0_8px_20px_-12px_oklch(0.88_0.06_85/0.45)]"
            >
              <span className="text-sm font-medium tracking-tight">{tab.label}</span>
              <span className="rounded-full bg-black/10 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-muted-foreground dark:bg-white/10">{tab.count}</span>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="mx-4 flex flex-col gap-4 rounded-2xl border border-white/8 bg-linear-to-r from-background/95 via-background/82 to-background/95 px-4 py-4 shadow-sm sm:mx-5 sm:px-5">
        <div className="flex items-start gap-3">
          <div className="rounded-2xl border border-[oklch(0.68_0.05_85/0.16)] bg-[oklch(0.68_0.05_85/0.08)] p-2.5">
            <MessagesSquare className="h-4.5 w-4.5 text-[oklch(0.82_0.05_85)]" />
          </div>
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold tracking-tight text-foreground">Chat snapshot</p>
              <Badge variant="outline">{filter === "all" ? "All gyms" : tabItems.find((t) => t.value === filter)?.label}</Badge>
            </div>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">Active gyms only — jump into open threads and reply to the gyms that wrote to you.</p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-amber-500/14 bg-amber-500/6 px-3.5 py-3">
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-amber-100/80">Needs reply</p>
            <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">{snapshot.needsReply}</p>
            <p className="mt-1 text-xs text-muted-foreground">Unread messages from gyms</p>
          </div>
          <div className="rounded-xl border border-emerald-500/14 bg-emerald-500/6 px-3.5 py-3">
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-emerald-200/80">Open threads</p>
            <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">{snapshot.open}</p>
            <p className="mt-1 text-xs text-muted-foreground">Conversations currently active</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/4 px-3.5 py-3">
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">No chat yet</p>
            <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">{snapshot.noChat}</p>
            <p className="mt-1 text-xs text-muted-foreground">Gyms that have not written yet</p>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mx-4 mb-4 rounded-2xl border border-dashed border-white/10 bg-white/2 px-6 py-14 text-center sm:mx-5">
          <MessageCircle className="mx-auto mb-3 h-8 w-8 text-muted-foreground/50" />
          <p className="text-sm font-medium text-foreground">No gyms in this view</p>
          <p className="mt-1 text-sm text-muted-foreground">Try another filter.</p>
        </div>
      ) : (
        <div className="overflow-hidden border-t border-white/8">
          <ApexDataTable
            data={filtered}
            columns={columns}
            noun="gyms"
            pageSize={10}
            rowClassName={(row) => (row.unread > 0 ? "bg-[oklch(0.68_0.05_85/0.035)] hover:bg-[oklch(0.68_0.05_85/0.06)]" : undefined)}
          />
        </div>
      )}
    </div>
  );
}

/* --------------------------------------------------------------- conversation */

function TenantContext({ tenant }: { tenant: Tenant | null | undefined }) {
  if (!tenant) return null;
  return (
    <ApexPanel className="p-4 text-sm" contentClassName="p-4">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Support context</p>
      <div className="flex flex-wrap gap-2">
        <StatusBadge status={tenant.status} />
      </div>
      <ul className="mt-3 space-y-1 text-muted-foreground">
        <li>Setup fee: {etb(tenant.setup_fee)}</li>
        <li>Yearly fee: {etb(tenant.yearly_fee)}</li>
        <li>Member limit: {tenant.member_limit}</li>
        <li>Modules: {tenant.modules.length}</li>
      </ul>
      <Link href={`/tenants/${tenant.tin}`} className="mt-3 inline-block text-xs font-medium text-[oklch(0.78_0.04_85)] hover:underline">
        Open tenant profile →
      </Link>
    </ApexPanel>
  );
}

function ChatThread({ thread, tenant, canReply, onChanged }: { thread: SupportThread; tenant: Tenant | null | undefined; canReply: boolean; onChanged: () => void }) {
  const [messages, setMessages] = useState<SupportMessage[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const files = useAttachments();
  const threadId = thread.id;

  const load = useCallback(async () => {
    try {
      const r = await api<Page<SupportMessage> | SupportMessage[]>(`/support/threads/${threadId}/messages/`);
      setMessages(Array.isArray(r) ? r : r.results);
      setError(null);
    } catch (e) {
      setError(errorText(e));
    }
  }, [threadId]);

  // Open the thread: fetch it, mark it read, then keep polling for new replies.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load().then(() => {
      api(`/support/threads/${threadId}/read/`, { method: "POST" }).then(onChanged).catch(() => {});
    });
    const t = setInterval(() => document.visibilityState === "visible" && void load(), 10_000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [threadId, load]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages?.length]);

  const withDividers = useMemo(
    () =>
      (messages ?? []).map((msg, i, all) => {
        const label = formatDateLabel(msg.created_at);
        return { msg, label, show: i === 0 || formatDateLabel(all[i - 1].created_at) !== label };
      }),
    [messages],
  );

  async function send() {
    const text = draft.trim();
    const images = files.urls;
    if ((!text && !images.length) || files.uploading || sending) return;
    setSending(true);
    try {
      await api(`/support/threads/${threadId}/messages/`, { method: "POST", body: { body: text, images } });
      setDraft("");
      files.clear();
      await load();
      onChanged();
      toast.success("Message sent");
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setSending(false);
    }
  }

  async function toggle() {
    try {
      await api(`/support/threads/${threadId}/${thread.status === "open" ? "close" : "reopen"}/`, { method: "POST" });
      toast.success(thread.status === "open" ? "Thread closed" : "Thread reopened");
      onChanged();
    } catch (e) {
      toast.error(errorText(e));
    }
  }

  const name = thread.tenant_name ?? "No branch";
  return (
    <div className="flex min-h-[calc(100svh-10rem)] flex-col gap-6">
      <ApexPageHeader
        title={name}
        description={`${tenant?.tin ?? thread.subject}${tenant ? ` · ${thread.subject}` : ""}`}
        breadcrumbs={[{ label: "Gym chat", href: "/support" }, { label: name }]}
        actions={
          <div className="flex flex-wrap gap-2">
            {tenant ? (
              <Button asChild variant="outline" size="sm" className="apex-row-action">
                <Link href={`/tenants/${tenant.tin}`}>View tenant</Link>
              </Button>
            ) : null}
            {canReply ? (
              thread.status === "open" ? (
                <Button variant="destructive" size="sm" className="apex-row-action" onClick={toggle}>
                  Close thread
                </Button>
              ) : (
                <Button variant="outline" size="sm" className="apex-row-action" onClick={toggle}>
                  Reopen thread
                </Button>
              )
            ) : null}
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <ApexPanel className="flex min-h-0 flex-1 flex-col overflow-hidden" contentClassName="flex flex-1 flex-col">
          <div ref={scrollRef} className="flex max-h-[min(62vh,540px)] min-h-[300px] flex-1 flex-col gap-3 overflow-y-auto p-4 sm:p-6">
            {error ? <ApexErrorAlert message={error} /> : null}
            {messages === null && !error ? (
              <ApexTableSkeleton rows={3} cols={2} />
            ) : messages && messages.length === 0 ? (
              <ApexEmptyState icon={MessageCircle} title="No messages yet" description="Messages from the gym will show up here." />
            ) : (
              withDividers.map(({ msg, show, label }) => {
                const fromApex = msg.side === "apex";
                return (
                  <div key={msg.id}>
                    {show ? <div className="apex-chat-date-divider">{label}</div> : null}
                    <div className={cn("flex max-w-[min(85%,28rem)] flex-col gap-1.5", fromApex ? "ml-auto items-end" : "items-start")}>
                      <p className="px-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                        {msg.sender_name ?? (fromApex ? "Apex" : "Gym")}
                      </p>
                      <div
                        className={cn(
                          "rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
                          fromApex ? "apex-chat-bubble-apex text-[oklch(0.94_0.01_85)]" : "apex-chat-bubble-tenant border border-white/6 text-foreground",
                        )}
                      >
                        {msg.images?.length ? (
                          <div className={cn(msg.body && "mb-2")}>
                            <MessageImages urls={msg.images} />
                          </div>
                        ) : null}
                        {msg.body ? <p className="whitespace-pre-wrap">{msg.body}</p> : null}
                      </div>
                      <p className="px-1 text-[10px] tabular-nums text-muted-foreground">
                        {new Date(msg.created_at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {canReply ? (
            <div className="apex-chat-composer space-y-3 p-4 sm:p-5" {...files.dropProps}>
              <AttachmentTray files={files} />
              <div className="flex items-stretch gap-3">
              <div className="flex items-center">
                <AttachButton files={files} disabled={sending} />
              </div>
              <Textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={thread.status === "closed" ? "Replying reopens this conversation" : "Write a message… (Enter to send, Shift+Enter for new line)"}
                rows={2}
                disabled={sending}
                className="min-h-[48px] resize-none border-white/10 bg-background/80 focus-visible:ring-[oklch(0.65_0.05_85/0.25)]"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void send();
                  }
                }}
              />
              <Button variant="apex" size="lg" className="h-auto shrink-0 px-5" disabled={sending || files.uploading || (!draft.trim() && !files.urls.length)} onClick={() => void send()}>
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" />
                    Send
                  </>
                )}
              </Button>
              </div>
            </div>
          ) : null}
        </ApexPanel>
        <TenantContext tenant={tenant} />
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------------- page */

export default function SupportPage() {
  const { can } = useAuth();
  const params = useSearchParams();
  const canReply = can("support", "create");
  const [search, setSearch] = useState("");
  const selectedId = Number(params.get("thread")) || null;
  const filterTin = params.get("tin");

  const threads = useLoad(() => apiAll<SupportThread>("/support/threads/"), []);
  const tenants = useLoad(() => (can("tenants") ? apiAll<Tenant>("/apex/tenants/") : Promise.resolve([] as Tenant[])), [can]);
  const reloadThreads = threads.reload;

  useEffect(() => {
    const t = setInterval(() => document.visibilityState === "visible" && reloadThreads(), 20_000);
    return () => clearInterval(t);
  }, [reloadThreads]);

  const allThreads = useMemo(() => threads.data ?? [], [threads.data]);
  const selected = allThreads.find((t) => t.id === selectedId) ?? null;

  // One row per gym (its most recent conversation), plus threads that belong to no branch.
  const allRows = useMemo<DirRow[]>(() => {
    const latest = new Map<number, SupportThread>();
    const unreadBy = new Map<number, number>();
    for (const t of allThreads) {
      if (t.tenant == null) continue;
      const cur = latest.get(t.tenant);
      if (!cur || (t.last_message_at ?? "") > (cur.last_message_at ?? "")) latest.set(t.tenant, t);
      unreadBy.set(t.tenant, (unreadBy.get(t.tenant) ?? 0) + unreadCount(t));
    }
    const rows: DirRow[] = (tenants.data ?? [])
      .filter((t) => t.status === "active" || latest.has(t.id))
      .map((t) => ({ key: `t${t.id}`, name: t.name, tin: t.tin, group: t.owner_group_name ?? undefined, logo: t.logo_url, thread: latest.get(t.id) ?? null, unread: unreadBy.get(t.id) ?? 0 }));
    for (const t of allThreads) {
      if (t.tenant == null) rows.push({ key: `x${t.id}`, name: t.tenant_name ?? "No branch", tin: "", logo: "", thread: t, unread: unreadCount(t) });
    }
    return rows.sort((a, b) => b.unread - a.unread || (b.thread?.last_message_at ?? "").localeCompare(a.thread?.last_message_at ?? "") || a.name.localeCompare(b.name));
  }, [allThreads, tenants.data]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = allRows;
    if (filterTin) list = list.filter((r) => r.tin === filterTin);
    if (q) list = list.filter((r) => `${r.name} ${r.tin} ${r.group ?? ""}`.toLowerCase().includes(q));
    return list;
  }, [allRows, search, filterTin]);

  if (selectedId) {
    if (selected) {
      const tenant = (tenants.data ?? []).find((t) => t.id === selected.tenant);
      return <ChatThread key={selected.id} thread={selected} tenant={tenant} canReply={canReply} onChanged={reloadThreads} />;
    }
    if (threads.loading) return <ApexPageLoader label="Loading conversation…" />;
    return (
      <div className="space-y-6">
        <ApexPageHeader title="Conversation" breadcrumbs={[{ label: "Gym chat", href: "/support" }, { label: "Conversation" }]} />
        <ApexEmptyState icon={LifeBuoy} title="Conversation not found" description="It may have been removed." />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <ApexPageHeader
        title="Gym chat"
        description={filterTin ? `Filtered to TIN ${filterTin}` : "Message active gyms — reply to unread threads or start a new chat"}
        breadcrumbs={filterTin ? [{ label: "Gym chat", href: "/support" }, { label: filterTin }] : undefined}
        actions={
          canReply ? (
            <div className="flex flex-wrap items-center gap-2">
              <ApexBroadcastChatDialog onDone={reloadThreads} />
              <ApexStartChatDialog defaultTin={filterTin ?? undefined} onDone={reloadThreads} />
            </div>
          ) : undefined
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <ApexSearchInput value={search} onChange={setSearch} placeholder="Filter by gym name or TIN…" className="sm:max-w-md" />
        <ApexResultCount shown={rows.length} total={allRows.length} noun="gyms" />
      </div>

      {threads.error ? <ApexErrorAlert message={threads.error} /> : null}

      <ApexPanel>
        {threads.loading && !threads.data ? (
          <div className="p-4 sm:p-6">
            <ApexTableSkeleton cols={5} />
          </div>
        ) : allRows.length === 0 ? (
          <div className="p-6">
            <ApexEmptyState icon={LifeBuoy} title="No active gyms" description="Active gyms will appear here for chat." action={canReply ? <ApexStartChatDialog onDone={reloadThreads} /> : undefined} />
          </div>
        ) : rows.length === 0 ? (
          <div className="p-6">
            <ApexEmptyState icon={MessageCircle} title="No gyms match" description={search.trim() || filterTin ? "Try a different search term, or clear the TIN filter." : "Every active gym will appear here for chat."} action={filterTin && canReply ? <ApexStartChatDialog defaultTin={filterTin} onDone={reloadThreads} /> : undefined} />
          </div>
        ) : (
          <DirectoryTable rows={rows} />
        )}
      </ApexPanel>
    </div>
  );
}
