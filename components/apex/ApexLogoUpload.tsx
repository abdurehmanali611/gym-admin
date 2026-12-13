"use client";

import { useRef, useState } from "react";
import { Building2, Loader2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { LOGO_ACCEPT, isCloudinaryConfigured, uploadImage } from "@/lib/cloudinary";

/** Gym logo picker: uploads straight to Cloudinary and hands back the https URL. */
export function ApexLogoUpload({ value, onChange, stacked = false }: { value: string; onChange: (url: string) => void; stacked?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return void toast.error("Please choose an image file.");
    setBusy(true);
    try {
      onChange(await uploadImage(file));
      toast.success("Logo uploaded");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not upload the image.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={stacked ? "flex flex-col items-center gap-3" : "flex items-center gap-4"}>
      <div className={(stacked ? "h-24 w-24" : "h-16 w-16") + " flex shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-white/5"}>
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="Gym logo" className="h-full w-full object-cover" />
        ) : (
          <Building2 className="h-6 w-6 text-[oklch(0.82_0.05_85)]" />
        )}
      </div>
      <div className={stacked ? "space-y-1.5 text-center" : "space-y-1.5"}>
        <input ref={input} type="file" accept={LOGO_ACCEPT} className="sr-only" tabIndex={-1} onChange={(e) => void pick(e)} />
        <div className={stacked ? "flex flex-wrap justify-center gap-2" : "flex flex-wrap gap-2"}>
          <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => (isCloudinaryConfigured() ? input.current?.click() : toast.error("Image upload is not configured in .env.local."))}>
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
            {value ? "Replace logo" : "Upload logo"}
          </Button>
          {value ? (
            <Button type="button" size="sm" variant="ghost" onClick={() => onChange("")}>
              <Trash2 className="mr-2 h-4 w-4" /> Remove
            </Button>
          ) : null}
        </div>
        <p className="text-xs text-muted-foreground">PNG, JPG or WebP. Optional.</p>
      </div>
    </div>
  );
}
