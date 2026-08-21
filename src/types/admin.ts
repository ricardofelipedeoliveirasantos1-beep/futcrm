export type AdminTab = 
  | 'dashboard' | 'organizations' | 'users' | 'subscriptions' 
  | 'payments' | 'trials' | 'cancelations' | 'metrics' 
  | 'alerts' | 'audit' | 'support' | 'notifications' | 'settings';

export type PlanType = 'basico' | 'premium';
export type SubscriptionStatus = 'trial' | 'active' | 'past_due' | 'canceled' | 'expired';
export type PaymentStatus = 'paid' | 'pending' | 'failed' | 'refunded' | 'canceled';
export type PaymentMethod = 'pix' | 'credit_card' | 'debit_card';
export type AlertSeverity = 'grave' | 'importante' | 'normal';
export type TicketStatus = 'open' | 'in_progress' | 'waiting_client' | 'resolved' | 'closed';
export type TicketPriority = 'normal' | 'important' | 'urgent';
export type NotificationType = 'info' | 'maintenance' | 'feature' | 'billing' | 'important';
export type SystemHealthStatus = 'normal' | 'attention' | 'error';

export interface DashboardMetrics {
  total_users: number;
  total_organizations: number;
  orgs_trial: number;
  orgs_active: number;
  orgs_past_due: number;
  orgs_canceled: number;
  orgs_basico: number;
  orgs_premium: number;
  trials_active: number;
  trials_expired: number;
  mrr: number;
  total_revenue: number;
}

export interface OrganizationAdmin {
  organization_id: string;
  name: string;
  plan_type: PlanType;
  subscription_status: SubscriptionStatus;
  created_at: string;
  trial_ends_at: string | null;
  subscription_ends_at: string | null;
  member_count: number;
  player_count?: number;
  match_count?: number;
  last_activity?: string | null;
  owner_id: string | null;
  owner_name: string | null;
  owner_email: string | null;
}

export interface UserAdmin {
  user_id: string;
  name: string | null;
  email: string | null;
  created_at: string;
  last_activity?: string | null;
  status?: 'active' | 'inactive';
  total_organizations: number;
  organizations: UserOrgMembership[];
}

export interface UserOrgMembership {
  organization_id: string;
  organization_name: string;
  role: string;
  joined_at?: string;
}

export interface TransactionAdmin {
  id: string;
  organization_id: string;
  organization_name: string;
  owner_name: string | null;
  plan_type: PlanType;
  amount: number;
  status: PaymentStatus;
  payment_method: PaymentMethod;
  reference_id: string;
  created_at: string;
}

export interface OrgHistoryEvent {
  id: string;
  organization_id: string;
  event_type: string;
  title: string;
  description: string;
  admin_name?: string;
  old_value?: string;
  new_value?: string;
  created_at: string;
}

export interface AdminAlert {
  id: string;
  title: string;
  description: string;
  severity: AlertSeverity;
  category: string;
  organization_id?: string;
  organization_name?: string;
  created_at: string;
  resolved?: boolean;
}

export interface AuditLogEntry {
  id: string;
  admin_name: string;
  action: string;
  organization_id?: string;
  organization_name?: string;
  user_id?: string;
  user_name?: string;
  old_value?: string;
  new_value?: string;
  ip_address?: string;
  created_at: string;
}

export interface SupportTicketMessage {
  id: string;
  ticket_id: string;
  sender_user_id?: string;
  sender_type: 'client' | 'admin' | 'system';
  message: string;
  is_automatic: boolean;
  created_at: string;
}

export interface SupportTicket {
  id: string;
  organization_id: string;
  organization_name: string;
  user_name: string;
  user_email: string;
  subject: string;
  message: string;
  priority: TicketPriority;
  status: TicketStatus;
  created_at: string;
  updated_at: string;
  messages?: SupportTicketMessage[];
}

export interface PlatformNotification {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  target_type: 'all' | 'premium' | 'basico' | 'trial' | 'specific';
  target_org_id?: string;
  target_org_name?: string;
  created_at: string;
  sent_by?: string;
}

export interface SystemHealthItem {
  service: string;
  status: SystemHealthStatus;
  last_check: string;
  details?: string;
}

export interface AdminGoal {
  id: string;
  title: string;
  target_value: number;
  current_value: number;
  unit: string;
  period: string;
}

export interface PeriodFilter {
  label: string;
  value: string;
  startDate: Date;
  endDate: Date;
}

export interface AdminCancelation {
  id: string;
  organization_id: string;
  organization_name: string;
  owner_name: string;
  owner_email: string;
  plan_type: PlanType;
  previous_plan?: PlanType;
  reason: string;
  feedback?: string;
  canceled_at: string;
  customer_since: string;
  monthly_value: number;
  can_reactivate: boolean;
}

export interface AdminTrial {
  id: string;
  organization_id: string;
  organization_name: string;
  owner_name: string;
  owner_email: string;
  plan_type: PlanType;
  trial_started: string;
  trial_ends: string;
  days_remaining: number;
  status: 'active' | 'expiring_soon' | 'expired' | 'converted';
  converted_at?: string;
}
