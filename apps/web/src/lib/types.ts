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
}

export interface Panel extends PublicShop {
  id: string;
  /** "support" is a platform admin: no cashier and no customer data. */
  role: 'owner' | 'barber' | 'support';
  visit_cooldown_minutes: number;
  platform_hold: boolean;
  setup_completed: boolean;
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
