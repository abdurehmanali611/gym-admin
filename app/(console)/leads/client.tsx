"use client";

import { useState } from "react";
import { Info, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { ApexInfoBanner } from "@/components/apex/layout/ApexInfoBanner";
import { ApexPageHeader } from "@/components/apex/layout/ApexPageHeader";
import { useCreateTenantSheet } from "@/components/console/create-tenant-sheet";
import { BranchRequestsPanel } from "../branch-requests/client";
import { PaymentRequestsPanel, type GymSignupCounts } from "@/components/apex/payments/PaymentRequestsPanel";

export default function SignupsPage() {
  const { can } = useAuth();
  const sheet = useCreateTenantSheet();
  const [gyms, setGyms] = useState<GymSignupCounts>({ loaded: false, total: 0, pending: 0 });
  return (
    <div className="space-y-8">
      <ApexPageHeader
        title="New signups"
        description="Gyms that registered themselves, and new branches that owners asked for"
        actions={
          can("tenants", "create") ? (
            <Button size="sm" variant="apex" onClick={sheet.open}>
              <Plus className="size-4" /> Create tenant manually
            </Button>
          ) : undefined
        }
      />
      <ApexInfoBanner icon={Info}>Approving a request creates the tenant. Its setup and yearly fees are billed like any other gym.</ApexInfoBanner>
      <div className="flex flex-col gap-8">
        {/* Whatever is waiting goes first: gym sign-ups with nothing pending move below the branch requests. */}
        <div className={gyms.pending > 0 ? "order-1" : "order-2"}>
          <PaymentRequestsPanel onCounts={setGyms} />
        </div>
        <div className={gyms.pending > 0 ? "order-2" : "order-1"}>
          <BranchRequestsPanel hideWhenEmpty={!gyms.loaded || gyms.total > 0} />
        </div>
      </div>
    </div>
  );
}
