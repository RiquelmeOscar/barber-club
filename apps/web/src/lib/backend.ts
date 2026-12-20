// The only module that knows how to reach the server. `rpc` has the contract of supabase.rpc():
// moving to a real Supabase project means replacing this file, not the screens.
import { AppError, isErrorCode, lookupResponseSchema, type LookupResponse } from '@barber/shared';
import { useSyncExternalStore } from 'react';
import { BASE_PATH } from './env.ts';
import type { AdminShop, Activity, Customer, Invite, MyContext, OpResult, Panel, PublicShop, Team } from './types.ts';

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

export interface TestUser {
  email: string;
  is_admin: boolean;
  shops: { role: 'owner' | 'barber'; shop: string; slug: string }[];
}

export const api = {
  // public
  publicShop: (slug: string) => rpc<PublicShop | null>('get_public_shop', { _slug: slug }),
  lookup: async (slug: string, phone: string, verificationToken?: string): Promise<LookupResponse> =>
    lookupResponseSchema.parse(await call('POST', '/functions/public-lookup', { slug, phone, verificationToken })),

  // session
  testUsers: () => call<TestUser[]>('GET', '/auth/test-users'),
  signIn: async (email: string) => session.set((await call<{ token: string }>('POST', '/auth/sign-in', { email })).token),
  /**
   * Leaves through a full page load: the next person starts clean, not on the previous one's screen.
   * The listeners are not told, because the route guard would redirect first and remember this page.
   */
  signOut: async () => {
    await call('POST', '/auth/sign-out', {}).catch(() => null);
    session.clear();
    location.assign(`${BASE_PATH}/login`);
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
