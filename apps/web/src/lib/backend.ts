// The only module that knows how to reach the server. `rpc` has the contract of supabase.rpc():
// moving to a real Supabase project means replacing this file, not the screens.
import {
  AppError, appointmentResponseSchema, isErrorCode, lookupResponseSchema,
  type AppointmentResponse, type LookupResponse, type PublicAppointment, type Week,
} from '@barber/shared';
import { useSyncExternalStore } from 'react';
import { BASE_PATH, SHOW_TEST_PROFILES } from './env.ts';
import type {
  Activity, AdminShop, Agenda, Availability, Customer, Invite, MyContext, OpResult, Panel, PublicShop, StaffHours, Team,
} from './types.ts';

// Per tab on purpose while local: an owner and a barber can be open side by side.
const TOKEN = 'barber-club-session';
const listeners = new Set<() => void>();

export const session = {
  get: (): string | null => {
    try {
      return sessionStorage.getItem(TOKEN);
    } catch {
      return null;
    }
  },
  clear() {
    try {
      sessionStorage.removeItem(TOKEN);
    } catch {
      // storage blocked: there was nothing to remove
    }
  },
  set(token: string | null) {
    try {
      if (token) sessionStorage.setItem(TOKEN, token);
      else session.clear();
    } catch {
      // storage blocked: the person will have to sign in again
    }
    listeners.forEach((notify) => notify());
  },
};
export const useSession = () =>
  useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    session.get,
  );

async function send(method: 'GET' | 'POST', path: string, body?: object): Promise<{ ok: boolean; payload: unknown }> {
  const token = session.get();
  const authorization = token ? `Bearer ${token}` : undefined;
  // Written out instead of DEMO so the build drops the demo database when it is off.
  if (import.meta.env.VITE_DEMO === 'true') {
    // Same shape as over HTTP: the body goes through JSON so undefined fields disappear.
    const { demoRequest } = await import('./demo.ts');
    const { status, payload } = await demoRequest({
      method,
      path: `/api${path}`,
      body: body && JSON.parse(JSON.stringify(body)),
      authorization,
      ip: '',
    });
    return { ok: status < 300, payload };
  }
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: { 'content-type': 'application/json', ...(authorization && { authorization }) },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new AppError('OFFLINE');
  }
  return { ok: res.ok, payload: await res.json().catch(() => null) };
}

async function call<T>(method: 'GET' | 'POST', path: string, body?: object): Promise<T> {
  const { ok, payload } = await send(method, path, body).catch((error: unknown) => {
    throw error instanceof AppError ? error : new AppError('UNEXPECTED');
  });
  if (ok) return payload as T;
  const { code, detail } = (payload ?? {}) as { code?: unknown; detail?: string };
  if (code === 'UNAUTHENTICATED') session.set(null);
  // The dev proxy answers without a code when the local API is down.
  throw new AppError(isErrorCode(code) ? code : 'OFFLINE', detail);
}

const rpc = <T = null>(name: string, args: object = {}) => call<T>('POST', `/rpc/${name}`, args);

export const toAppError = (error: unknown): AppError =>
  error instanceof AppError ? error : new AppError('UNEXPECTED');

export const api = {
  // public
  publicShop: (slug: string) => rpc<PublicShop | null>('get_public_shop', { _slug: slug }),
  lookup: async (slug: string, phone: string, verificationToken?: string): Promise<LookupResponse> =>
    lookupResponseSchema.parse(await call('POST', '/functions/public-lookup', { slug, phone, verificationToken })),

  /** Days from `from` (today if missing) with something free. Without `staff`, with anyone. */
  availability: (slug: string, service: string, staff: string | null, from?: string, days?: number) =>
    rpc<Availability>('get_availability', { _slug: slug, _service: service, _staff: staff, _from: from, _days: days }),
  requestAppointment: async (
    slug: string,
    request: { phone: string; service: string; staff: string | null; date: string; time: string },
    key: string,
    verificationToken?: string,
  ): Promise<AppointmentResponse> =>
    appointmentResponseSchema.parse(await call('POST', '/functions/request-appointment', { slug, ...request, key, verificationToken })),
  appointmentStatus: (slug: string, key: string) =>
    rpc<PublicAppointment | null>('get_appointment_status', { _slug: slug, _key: key }),

  // session
  signIn: async (email: string) => session.set((await call<{ token: string }>('POST', '/auth/sign-in', { email })).token),
  /**
   * Leaves through a full page load: the next person starts clean, not on the previous one's screen.
   * The listeners are not told, because the route guard would redirect first and remember this page.
   */
  signOut: async () => {
    await call('POST', '/auth/sign-out', {}).catch(() => null);
    session.clear();
    // In the demo, back to the guide with the data of every profile.
    location.assign(`${BASE_PATH}${SHOW_TEST_PROFILES ? '/' : '/login'}`);
  },
  /** Asks for another sign-in and comes back to the same screen. */
  switchUser: async () => {
    await call('POST', '/auth/sign-out', {}).catch(() => null);
    session.set(null);
  },
  me: () => rpc<MyContext>('my_context'),

  // cashier
  panel: (slug: string) => rpc<Panel>('get_panel', { _slug: slug }),
  findCustomer: (shop: string, phone: string) => rpc<Customer | null>('find_customer', { _shop: shop, _phone: phone }),
  customers: (shop: string, query: string) => rpc<Customer[]>('list_customers', { _shop: shop, _query: query }),
  activity: (shop: string) => rpc<Activity[]>('list_activity', { _shop: shop }),
  register: (
    shop: string,
    c: { phone: string; name: string; consent: boolean; marketing: boolean; referrer: string | null },
    key: string,
  ) =>
    rpc<OpResult & { referrer: 'none' | 'linked' | 'not_found' | 'self' }>('register_customer', {
      _shop: shop,
      _phone: c.phone,
      _first_name: c.name,
      _consent: c.consent,
      _key: key,
      _referrer_phone: c.referrer,
      _consent_marketing: c.marketing,
    }),
  addVisit: (shop: string, customer: string, key: string, forceNote?: string) =>
    rpc<OpResult & { referral_credited: boolean }>('add_visit', {
      _shop: shop,
      _customer: customer,
      _key: key,
      ...(forceNote !== undefined && { _force: true, _note: forceNote }),
    }),
  redeem: (shop: string, customer: string, reward: string, key: string) =>
    rpc<OpResult>('redeem_reward', { _shop: shop, _customer: customer, _reward: reward, _key: key }),
  adjust: (shop: string, customer: string, delta: number, note: string, key: string) =>
    rpc<OpResult>('adjust_points', { _shop: shop, _customer: customer, _delta: delta, _note: note, _key: key }),
  voidEvent: (event: string, reason: string, key: string) =>
    rpc<OpResult>('void_event', { _event: event, _reason: reason, _key: key }),
  anonymize: (shop: string, customer: string) => rpc('anonymize_customer', { _shop: shop, _customer: customer }),

  // appointments. Times without zone: they are the ones of the shop.
  /** From a day (today if none is given), as many days as asked. */
  agenda: (shop: string, date?: string, days = 1) => rpc<Agenda>('get_agenda', { _shop: shop, _date: date, _days: days }),
  book: (
    shop: string,
    a: { customer: string; service: string; staff: string; date: string; time: string; outsideHours: boolean },
    key: string,
  ) =>
    rpc<OpResult>('create_appointment', {
      _shop: shop, _customer: a.customer, _service: a.service, _staff: a.staff, _starts: `${a.date} ${a.time}`,
      _key: key, _outside_hours: a.outsideHours,
    }),
  decide: (shop: string, appointment: string, accept: boolean, key: string) =>
    rpc<OpResult>('decide_appointment', { _shop: shop, _appointment: appointment, _accept: accept, _key: key }),
  cancelAppointment: (shop: string, appointment: string, key: string) =>
    rpc<OpResult>('cancel_appointment', { _shop: shop, _appointment: appointment, _key: key }),
  block: (shop: string, staff: string | null, starts: string, ends: string, key: string) =>
    rpc<{ id: string; appointments: number }>('create_block', { _shop: shop, _staff: staff, _starts: starts, _ends: ends, _key: key }),
  unblock: (shop: string, block: string) => rpc('delete_block', { _shop: shop, _block: block }),
  hours: (shop: string) => rpc<StaffHours[]>('get_hours', { _shop: shop }),
  saveHours: (shop: string, user: string, hours: Week) => rpc('save_hours', { _shop: shop, _user: user, _hours: hours }),

  // configuration and team
  saveSettings: (shop: string, settings: object) => rpc('save_settings', { _shop: shop, _settings: settings }),
  completeSetup: (shop: string) => rpc('complete_setup', { _shop: shop }),
  setStatus: (shop: string, status: 'active' | 'paused' | 'archived', reason?: string) =>
    rpc('set_shop_status', { _shop: shop, _status: status, _reason: reason ?? null }),
  team: (shop: string) => rpc<Team>('list_team', { _shop: shop }),
  invite: (shop: string, email: string, role: string) =>
    rpc<Invite>('invite_member', { _shop: shop, _email: email, _role: role }),
  cancelInvite: (shop: string, invite: string) => rpc('cancel_invite', { _shop: shop, _invite: invite }),
  acceptInvite: (token: string, name: string) =>
    rpc<{ slug: string; name: string }>('accept_invite', { _token: token, _display_name: name }),
  setRole: (shop: string, user: string, role: string) => rpc('set_member_role', { _shop: shop, _user: user, _role: role }),
  removeMember: (shop: string, user: string) => rpc('remove_member', { _shop: shop, _user: user }),

  // platform
  adminShops: () => rpc<AdminShop[]>('admin_list_shops'),
  createShop: (name: string, email: string, slug: string) =>
    rpc<{ id: string; slug: string; invite: Invite }>('create_shop', { _name: name, _owner_email: email, _slug: slug || null }),
};
