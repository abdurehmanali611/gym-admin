"use client";

import { useMemo } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ApexDataTable } from "@/components/apex/layout/ApexDataTable";
import { ApexEmptyState } from "@/components/apex/layout/ApexEmptyState";
import { ApexTenantTabShell } from "@/components/apex/tenant/ApexTenantTabShell";
import { fmtDate, titleCase } from "@/lib/format";
import type { StaffUser } from "@/lib/types";

type Props = {
  users: StaffUser[];
  busyId: number | null;
  canEdit: boolean;
  onToggleLogin: (user: StaffUser) => void | Promise<void>;
};

export function ApexTenantStaffTable({ users, busyId, canEdit, onToggleLogin }: Props) {
  const disabledCount = users.filter((u) => !u.is_active).length;

  const columns = useMemo<ColumnDef<StaffUser>[]>(
    () => [
      {
        id: "username",
        header: "Username",
        meta: { label: "Username" },
        accessorFn: (u) => `${u.username} ${u.first_name} ${u.last_name}`,
        cell: ({ row }) => (
          <span className="block">
            <span className="block font-medium">{row.original.username}</span>
            <span className="block text-xs text-muted-foreground">{[row.original.first_name, row.original.last_name].filter(Boolean).join(" ") || "No name"}</span>
          </span>
        ),
      },
      {
        id: "role",
        header: "Role",
        meta: { label: "Role" },
        accessorFn: (u) => u.custom_role_name ?? u.role,
        cell: ({ row }) => <span className="text-muted-foreground">{row.original.custom_role_name ?? titleCase(row.original.role)}</span>,
      },
      {
        id: "joined",
        header: "Joined",
        meta: { label: "Joined" },
        accessorFn: (u) => u.date_joined,
        cell: ({ row }) => <span className="whitespace-nowrap text-sm text-muted-foreground">{fmtDate(row.original.date_joined)}</span>,
      },
      {
        id: "login",
        header: "Login",
        meta: { label: "Login" },
        accessorFn: (u) => (u.is_active ? "active" : "disabled"),
        cell: ({ row }) => (row.original.is_active ? <Badge variant="success">Active</Badge> : <Badge variant="destructive">Disabled</Badge>),
      },
      {
        id: "action",
        header: () => <div className="text-right">Action</div>,
        enableSorting: false,
        enableHiding: false,
        cell: ({ row }) => (
          <div className="text-right">
            {canEdit ? (
              <Button
                size="sm"
                variant={row.original.is_active ? "destructive" : "success"}
                className="apex-row-action"
                disabled={busyId === row.original.id}
                onClick={() => onToggleLogin(row.original)}
              >
                {row.original.is_active ? "Disable" : "Enable"}
              </Button>
            ) : (
              <span className="text-xs text-muted-foreground">—</span>
            )}
          </div>
        ),
      },
    ],
    [busyId, canEdit, onToggleLogin],
  );

  return (
    <ApexTenantTabShell
      title="Staff accounts"
      description="Emergency per-user login disable. It does not change roles or passwords."
      icon={Users}
      tone="emerald"
      contentClassName="px-0 py-0"
      actions={disabledCount > 0 ? <Badge variant="destructive">{disabledCount} disabled</Badge> : <Badge variant="success">All active</Badge>}
    >
      {users.length === 0 ? (
        <div className="px-5 py-5 sm:px-6">
          <ApexEmptyState icon={Users} title="No staff accounts" description="Staff will appear here once created for this branch." />
        </div>
      ) : (
        <ApexDataTable data={users} columns={columns} noun="staff accounts" pageSize={10} />
      )}
    </ApexTenantTabShell>
  );
}
