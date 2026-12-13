"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { api, apiAll, errorText } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { fmtDateTime, titleCase } from "@/lib/format";
import type { FeedbackRow, FeedbackStatus } from "@/lib/types";
import { useLoad } from "@/lib/use-load";
import {
  EmptyState,
  ErrorBanner,
  FilterTabs,
  NativeSelect,
  PageHeader,
  StatusBadge,
  TableSkeleton,
} from "@/components/console/common";

const STATUSES: FeedbackStatus[] = ["new", "reviewed", "planned", "done", "dismissed"];
type Filter = "all" | FeedbackStatus;
type Kind = "all" | "feedback" | "bug" | "idea";

function FeedbackCard({ item, canEdit, onSaved }: { item: FeedbackRow; canEdit: boolean; onSaved: () => void }) {
  const [status, setStatus] = useState<FeedbackStatus>(item.status);
  const [note, setNote] = useState(item.admin_note);
  const [busy, setBusy] = useState(false);
  const dirty = status !== item.status || note !== item.admin_note;

  async function save() {
    setBusy(true);
    try {
      await api(`/feedback/${item.id}/`, { method: "PATCH", body: { status, admin_note: note.trim() } });
      toast.success("Saved.");
      onSaved();
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline" className="uppercase">
          {item.kind}
        </Badge>
        <StatusBadge status={item.status} />
        <span className="text-sm font-medium">{item.from_name ?? "Unknown"}</span>
        {item.from_role ? <span className="text-xs text-muted-foreground">{titleCase(item.from_role)}</span> : null}
        {item.tenant_name ? <span className="text-xs text-muted-foreground">· {item.tenant_name}</span> : null}
        <span className="ml-auto text-xs text-muted-foreground">{fmtDateTime(item.created_at)}</span>
      </div>
      <p className="mt-3 whitespace-pre-wrap text-sm">{item.body}</p>
      {canEdit ? (
        <div className="mt-4 grid gap-3 border-t pt-3 sm:grid-cols-[10rem_1fr_auto] sm:items-start">
          <NativeSelect value={status} onChange={(e) => setStatus(e.target.value as FeedbackStatus)} aria-label="Status">
            {STATUSES.map((s) => (
              <option key={s} value={s} className="bg-popover">
                {titleCase(s)}
              </option>
            ))}
          </NativeSelect>
          <Textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            placeholder="Internal note (only operators see this)"
          />
          <Button onClick={save} disabled={busy || !dirty}>
            {busy ? "Saving..." : "Save"}
          </Button>
        </div>
      ) : item.admin_note ? (
        <p className="mt-3 border-t pt-3 text-sm text-muted-foreground">Note: {item.admin_note}</p>
      ) : null}
    </article>
  );
}

export default function FeedbackPage() {
  const { can } = useAuth();
  const canEdit = can("feedback", "edit");
  const [status, setStatus] = useState<Filter>("all");
  const [kind, setKind] = useState<Kind>("all");
  const items = useLoad(
    () =>
      apiAll<FeedbackRow>("/feedback/", {
        ...(status !== "all" ? { status } : {}),
        ...(kind !== "all" ? { kind } : {}),
      }),
    [status, kind],
  );
  const rows = items.data ?? [];

  return (
    <>
      <PageHeader
        title="Feedback"
        description="Feedback, bug reports and ideas sent from the gyms. Triage each one and leave a note for the team."
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <FilterTabs<Filter>
          value={status}
          onChange={setStatus}
          options={[{ value: "all", label: "All" }, ...STATUSES.map((s) => ({ value: s, label: titleCase(s) }))]}
        />
        <FilterTabs<Kind>
          value={kind}
          onChange={setKind}
          options={[
            { value: "all", label: "Any type" },
            { value: "feedback", label: "Feedback" },
            { value: "bug", label: "Bugs" },
            { value: "idea", label: "Ideas" },
          ]}
        />
      </div>
      {items.error ? <ErrorBanner message={items.error} onRetry={items.reload} /> : null}
      {items.loading && !items.data ? (
        <TableSkeleton rows={4} />
      ) : rows.length === 0 ? (
        <EmptyState title="Nothing here" hint="Feedback sent from the owner and branch apps appears in this inbox." />
      ) : (
        <div className="space-y-3">
          {rows.map((r) => (
            <FeedbackCard key={`${r.id}-${r.status}-${r.admin_note}`} item={r} canEdit={canEdit} onSaved={items.reload} />
          ))}
        </div>
      )}
    </>
  );
}
