"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Megaphone, MessageCirclePlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api, apiAll, errorText } from "@/lib/api";
import type { SupportThread, Tenant } from "@/lib/types";
import { ApexTenantPropertyPicker } from "@/components/apex/feedback/ApexTenantPropertyPicker";
import { ApexTenantMultiPropertyPicker } from "@/components/apex/feedback/ApexTenantMultiPropertyPicker";

type Option = { tinNumber: string; hotelDisplayName: string; group?: string };

/** Active gyms, in the shape the property pickers expect. */
function useActiveGyms(open: boolean) {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!open) return;
    let off = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    apiAll<Tenant>("/apex/tenants/", { status: "active" })
      .then((list) => !off && setTenants(list))
      .catch((e) => toast.error(errorText(e)))
      .finally(() => !off && setLoading(false));
    return () => {
      off = true;
    };
  }, [open]);
  // A branch is a tenant row; branches are grouped under the tenant (owner group) they belong to.
  const options: Option[] = tenants
    .map((t) => ({ tinNumber: t.tin, hotelDisplayName: t.name, group: t.owner_group_name ?? t.name }))
    .sort((a, b) => (a.group ?? "").localeCompare(b.group ?? "") || a.hotelDisplayName.localeCompare(b.hotelDisplayName));
  return { tenants, options, loading };
}

/** The gym backend wants a subject; the dialogs only ask for a message, so use its first line. */
const subjectFrom = (message: string) => message.trim().split("\n")[0].slice(0, 60) || "Message from Apex";

export function ApexStartChatDialog({ defaultTin, onDone, trigger }: { defaultTin?: string; onDone?: () => void; trigger?: ReactNode }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [tin, setTin] = useState(defaultTin ?? "");
  const [message, setMessage] = useState("");
  const { tenants, options, loading } = useActiveGyms(open);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (open && defaultTin) setTin(defaultTin);
  }, [open, defaultTin]);

  const canSubmit = Boolean(tin.trim()) && Boolean(message.trim()) && !submitting;

  const start = async () => {
    const tenant = tenants.find((t) => t.tin === tin.trim());
    if (!tenant) return void toast.error("Select a gym");
    if (!message.trim()) return void toast.error("Enter an opening message");
    setSubmitting(true);
    try {
      const thread = await api<SupportThread>("/support/threads/", { method: "POST", body: { tenant: tenant.id, subject: subjectFrom(message), body: message.trim() } });
      toast.success("Chat opened");
      setOpen(false);
      setTin(defaultTin ?? "");
      setMessage("");
      onDone?.();
      router.push(`/support?thread=${thread.id}`);
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button variant="apex" size="default" className="gap-2">
            <MessageCirclePlus className="h-4 w-4" />
            Start chat
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Start a gym chat</DialogTitle>
          <DialogDescription>Pick a gym or one of its branches and write your opening message. Both are required.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="apex-chat-property">
              Gym or branch <span className="text-destructive">*</span>
            </Label>
            <ApexTenantPropertyPicker id="apex-chat-property" options={options} value={tin} onValueChange={setTin} loading={loading} disabled={submitting} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="apex-chat-message">
              Opening message <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="apex-chat-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Hi — we're checking in about your yearly subscription…"
              rows={3}
              disabled={submitting}
              className="w-full resize-none"
            />
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="apex" size="lg" className="w-full sm:w-auto" disabled={!canSubmit} onClick={() => void start()}>
            {submitting ? "Opening…" : "Open chat"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ApexBroadcastChatDialog({ onDone }: { onDone?: () => void }) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [tins, setTins] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const { tenants, options, loading } = useActiveGyms(open);

  const canSubmit = tins.length > 0 && Boolean(message.trim()) && !submitting && !loading;

  const send = async () => {
    if (tins.length === 0) return void toast.error("Select at least one gym");
    if (!message.trim()) return void toast.error("Enter a broadcast message");
    const ids = tenants.filter((t) => tins.includes(t.tin)).map((t) => t.id);
    setSubmitting(true);
    try {
      const r = await api<{ sent: number }>("/support/threads/broadcast/", { method: "POST", body: { subject: subjectFrom(message), body: message.trim(), tenants: ids } });
      toast.success(`Broadcast sent to ${r.sent} branch${r.sent === 1 ? "" : "es"}`);
      setOpen(false);
      setTins([]);
      setMessage("");
      onDone?.();
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setTins([]);
          setMessage("");
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="default" className="gap-2">
          <Megaphone className="h-4 w-4" />
          Broadcast
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Broadcast to gyms</DialogTitle>
          <DialogDescription>Tick the branches that should receive this message, or a whole gym to select all its branches. Each selected branch gets its own chat thread with the same opening message.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="apex-broadcast-properties">
              Branches <span className="text-destructive">*</span>
            </Label>
            <ApexTenantMultiPropertyPicker id="apex-broadcast-properties" options={options} value={tins} onValueChange={setTins} loading={loading} disabled={submitting} />
            <p className="text-xs text-muted-foreground">Only active branches appear here, grouped by gym. Max 50 per broadcast.</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="apex-broadcast-message">
              Message <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="apex-broadcast-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Announcement for the selected gyms…"
              rows={4}
              disabled={submitting}
              className="w-full resize-none"
            />
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="apex" size="lg" className="w-full sm:w-auto" disabled={!canSubmit} onClick={() => void send()}>
            {submitting ? "Sending…" : "Send broadcast"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
