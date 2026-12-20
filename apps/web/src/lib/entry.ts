import type { TestUser } from './backend.ts';
import type { MyContext } from './types.ts';

const LAST_SHOP = 'barber-club-last-shop';

/** The shop last opened on this device: only its address, nothing about the person. */
export const lastShop = {
  get: (): string | null => {
    try {
      return localStorage.getItem(LAST_SHOP);
    } catch {
      return null;
    }
  },
  set(slug: string) {
    try {
      localStorage.setItem(LAST_SHOP, slug);
    } catch {
      // storage blocked: the person will choose the shop again
    }
  },
};

const panelUrl = (slug: string) => `/panel/${slug}`;
const placesOf = (me: MyContext) => [...(me.is_admin ? ['/admin'] : []), ...me.shops.map((s) => panelUrl(s.slug))];

/** With a single place to go there is nothing to choose. */
export const onlyPlace = (me: MyContext): string | null => {
  const places = placesOf(me);
  return places.length === 1 ? places[0]! : null;
};

/** First screen after signing in. `last` may belong to another person who used the same phone. */
export function landing(me: MyContext, last: string | null): string {
  const only = onlyPlace(me);
  if (only) return only;
  if (last && placesOf(me).includes(panelUrl(last))) return panelUrl(last);
  return me.is_admin ? '/admin' : '/';
}

export interface DemoShop {
  slug: string;
  name: string;
  people: { email: string; role: 'owner' | 'barber' }[];
}

export function groupTestUsers(users: TestUser[]): { shops: DemoShop[]; others: { email: string; is_admin: boolean }[] } {
  const shops = new Map<string, DemoShop>();
  for (const user of users) {
    for (const s of user.shops) {
      const group = shops.get(s.slug) ?? { slug: s.slug, name: s.shop, people: [] };
      group.people.push({ email: user.email, role: s.role });
      shops.set(s.slug, group);
    }
  }
  for (const group of shops.values()) group.people.sort((a, b) => Number(b.role === 'owner') - Number(a.role === 'owner'));
  return {
    shops: [...shops.values()].sort((a, b) => a.name.localeCompare(b.name, 'es')),
    others: users.filter((u) => u.is_admin || !u.shops.length).map(({ email, is_admin }) => ({ email, is_admin })),
  };
}
