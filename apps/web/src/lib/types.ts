export type ShopStatus = 'active' | 'paused' | 'archived';
export type EventType = 'visit' | 'referral' | 'welcome' | 'redeem' | 'adjust' | 'void';

export interface Reward {
  id?: string;
  name: string;
  description?: string | null;
  cost: number;
}
export interface Service {
  id?: string;
  name: string;
  price: number;
  duration_minutes?: number;
}

export interface PublicShop {
  slug: string;
  name: string;
  tagline: string | null;
  brand_color: string;
  pts_per_visit: number;
  pts_per_referral: number;
  pts_welcome: number;
  timezone: string;
  status: ShopStatus;
  rewards: Reward[];
  services: Service[];
  /** Who takes appointments. */
  staff: { id: string; name: string }[];
}

export interface Panel extends Omit<PublicShop, 'staff'> {
  id: string;
  /** "support" is a platform admin: no cashier and no customer data. */
  role: 'owner' | 'barber' | 'support';
  visit_cooldown_minutes: number;
  platform_hold: boolean;
  setup_completed: boolean;
  /** Requests waiting for an answer. Only for owners. */
  pending_appointments: number | null;
}

export interface Customer {
  id: string;
  phone: string;
  first_name: string;
  balance: number;
  visits: number;
  last_visit_at: string | null;
  created_at: string;
}

export interface OpResult {
  customer: Customer;
  points: number;
  replayed: boolean;
}

export interface Activity {
  id: string;
  created_at: string;
  type: EventType;
  points: number;
  note: string | null;
  customer_name: string | null;
  referred_name: string | null;
  actor_name: string;
  voided: boolean;
}

export interface MyContext {
  email: string;
  is_admin: boolean;
  shops: { slug: string; name: string; role: 'owner' | 'barber'; status: ShopStatus }[];
}

export interface Invite {
  id: string;
  email: string;
  role: 'owner' | 'barber';
  token: string;
}

export interface Team {
  members: { user_id: string; email: string; role: 'owner' | 'barber'; display_name: string | null; is_me: boolean }[];
  invites: { id: string; email: string; role: 'owner' | 'barber'; expires_at: string; expired: boolean }[];
}

export interface AdminShop {
  id: string;
  slug: string;
  name: string;
  status: ShopStatus;
  created_at: string;
  setup_completed: boolean;
  owners: string[];
  pending_owner: string | null;
  barbers: number;
  customers: number;
  visits_7d: number;
}

/** Dates and times in the local time of the shop. Only days with something free. */
export interface Availability {
  days: { date: string; times: string[] }[];
}

export interface AgendaItem {
  id: string;
  state: 'pending' | 'confirmed';
  starts_at: string;
  ends_at: string;
  /** Already finished: nothing left to change. */
  over: boolean;
  service: string;
  price: number;
  staff_id: string;
  /** Null when they are no longer in the team. */
  staff: string | null;
  customer: { first_name: string | null; phone: string | null };
}
export interface AgendaBlock {
  id: string;
  /** Null: the whole shop. */
  staff_id: string | null;
  starts_at: string;
  ends_at: string;
}
export interface Agenda {
  /** First day of the ones asked for. */
  date: string;
  today: string;
  me: string;
  staff: { id: string; name: string; has_hours: boolean }[];
  appointments: AgendaItem[];
  blocks: AgendaBlock[];
  pending: AgendaItem[];
  orphans: AgendaItem[];
}

export interface StaffHours {
  id: string;
  name: string;
  hours: { weekday: number; opens: string; closes: string }[];
}
