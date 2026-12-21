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
