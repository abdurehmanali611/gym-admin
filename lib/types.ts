export type TenantStatus = "pending" | "active" | "locked" | "suspended";

export type Permissions = Record<string, string[]>;

export type AuthUser = {
  id: number;
  username: string;
  name: string;
  phone: string;
  role: string;
  custom_role: string | null;
  must_change_password: boolean;
  owner_group_id: number | null;
  tenant: { id: number; name: string; tin: string; status: TenantStatus } | null;
  permissions: Permissions;
};

export type Page<T> = { count: number; next: string | null; previous: string | null; results: T[] };

export type Tenant = {
  id: number;
  name: string;
  tin: string;
  status: TenantStatus;
  owner_group: number | null;
  owner_group_name: string | null;
  modules: string[];
  member_limit: number;
  staff_limit: number;
  city: string;
  address: string;
  phone: string;
  logo_url: string;
  setup_fee: string;
  yearly_fee: string;
  sales_agent: number | null;
  status_reason?: string;
  /** The tenant's main branch (one per owner group). */
  is_main?: boolean;
  /** Free trial end (YYYY-MM-DD): no invoice is chased and the branch is not locked until then. */
  free_trial_ends_at?: string | null;
  /** Demo branch: never overdue or locked. */
  is_illustration?: boolean;
  /** Billing hold: billing paused and the branch's staff blocked until released. */
  billing_hold?: boolean;
  billing_notes?: string;
  created_at: string;
};

export type BranchRequest = {
  id: number;
  owner_group: number;
  owner_group_name: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  tin: string;
  status: "pending" | "approved" | "rejected";
  decision_note: string;
  decided_at: string | null;
  tenant: number | null;
  created_at: string;
};

export type InvoiceStatus = "due" | "submitted" | "paid" | "overdue";

export type Invoice = {
  id: number;
  tenant: number;
  tenant_name: string;
  tenant_tin: string;
  kind: "setup" | "yearly";
  amount: string;
  period_start: string | null;
  period_end: string | null;
  due_date: string;
  status: InvoiceStatus;
  paid_at: string | null;
};

export type ApexPayment = {
  id: number;
  method: "cash" | "telebirr" | "cbe";
  reference: string;
  total_amount: string;
  status: "submitted" | "approved" | "rejected";
  paid_by_name: string | null;
  paid_by_role: string | null;
  decision_note: string;
  decided_at: string | null;
  created_at: string;
  lines: { invoice: number; tenant: number; tenant_name: string; kind: "setup" | "yearly"; amount: string }[];
};

export type AuditRow = {
  id: number;
  tenant: number | null;
  actor_name: string;
  action: string;
  entity: string;
  entity_id: string;
  detail: Record<string, unknown>;
  created_at: string;
};

export type StaffUser = {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  phone: string;
  role: string;
  custom_role_name: string | null;
  is_active: boolean;
  date_joined: string;
};

export type BranchSummary = {
  tenant: { id: number; name: string; tin: string; status: string };
  range: { from: string; to: string };
  revenue: {
    total: string;
    members: string;
    freelancers: string;
    walk_ins: string;
    by_method: Record<string, string>;
  };
  members: {
    total: number;
    new: number;
    by_status: Record<string, number>;
    freelancers_active: number;
  };
  attendance: {
    allowed: number;
    denied: number;
    by_day: { date: string; allowed: number; denied: number }[];
    peak_hours: { hour: number; count: number }[];
  };
  dues: { open_requests: number; open_amount: string };
  expiring_soon: number;
};

export type LeadStatus = "new" | "contacted" | "won" | "lost";

export type Lead = {
  id: number;
  name: string;
  phone: string;
  gym_name: string;
  city: string;
  source: string;
  status: LeadStatus;
  note: string;
  assigned_agent: number | null;
  assigned_agent_name: string | null;
  created_tenant: number | null;
  created_tenant_name: string | null;
  created_at: string;
};

export type Agent = {
  id: number;
  username: string;
  name: string;
  first_name: string;
  last_name: string;
  phone: string;
  is_active: boolean;
  email?: string;
  city?: string;
  notes?: string;
  created_at?: string;
  setup_percent: string;
  yearly_percent: string;
  tenants: number;
  leads: Record<LeadStatus, number>;
};

export type Commission = {
  agent: { id: number; name: string };
  range: { from: string | null; to: string | null };
  rule: { setup_percent: string; yearly_percent: string };
  base: { setup: string; yearly: string };
  commission: { setup: string; yearly: string; total: string };
  lines: {
    payment_id: number;
    decided_at: string;
    tenant: { id: number; name: string };
    kind: string;
    amount: string;
    percent: string;
    commission: string;
  }[];
};

export type OwnerRow = {
  id: number;
  username: string;
  name: string;
  phone: string;
  is_active: boolean;
  must_change_password: boolean;
  last_login: string | null;
  owner_group: { id: number; name: string } | null;
  branches: { id: number; name: string; tin: string; status: string }[];
};

export type OwnerGroup = {
  id: number;
  name: string;
  contact_name: string;
  contact_phone: string;
  contact_email: string;
  owners: unknown[];
  branches: unknown[];
};

export type ApexSummary = {
  tenants: { total: number; by_status: Record<TenantStatus, number> };
  overdue_invoices: { count: number; amount: string };
  payments_waiting: number;
  pending_branch_requests: number;
  new_leads: number;
  open_support_threads: number;
  revenue: { year: number; yearly_fees: string; setup_fees: string; total: string };
};

export type FeedbackStatus = "new" | "reviewed" | "planned" | "done" | "dismissed";

export type FeedbackRow = {
  id: number;
  kind: "feedback" | "bug" | "idea";
  body: string;
  status: FeedbackStatus;
  admin_note: string;
  from_name: string | null;
  from_role: string | null;
  tenant: number | null;
  tenant_name: string | null;
  created_at: string;
};

export type SupportThread = {
  id: number;
  subject: string;
  status: "open" | "closed";
  tenant: number | null;
  tenant_name: string | null;
  opened_by_name: string | null;
  opened_by_role: string | null;
  unread: number | boolean;
  last_message: { side: "tenant" | "apex"; body: string; created_at: string } | null;
  last_message_at: string | null;
};

export type SupportMessage = {
  id: number;
  side: "tenant" | "apex";
  sender: number | null;
  sender_name: string | null;
  body: string;
  images?: string[];
  created_at: string;
};

export type AppNotification = {
  id: number;
  kind: string;
  title: string;
  body: string;
  data: Record<string, unknown>;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
};

export const MODULES: { key: string; label: string; description: string; required?: boolean }[] = [
  { key: "memberships", label: "Memberships", description: "Members, plans and payment instructions. Always on.", required: true },
  { key: "access_control", label: "Access control", description: "Door devices, fingerprint and face allow-lists." },
  { key: "classes", label: "Classes", description: "Timetable, capacity and bookings." },
  { key: "payments", label: "Payments", description: "Member payment requests, walk-ins and cash closing." },
  { key: "inventory", label: "Inventory", description: "Products and stock for the front desk." },
  { key: "hr", label: "HR", description: "Staff records, attendance and payroll." },
  { key: "marketing", label: "Marketing", description: "Announcements and member campaigns." },
  { key: "equipment", label: "Equipment", description: "Equipment register and maintenance." },
];

export type PricingRule = {
  id: number;
  modules: string[];
  max_members: number;
  setup_fee: string;
  yearly_fee: string;
  description: string;
  is_active: boolean;
  created_at: string;
};
