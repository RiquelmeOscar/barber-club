// Where each person lands, and the demo users grouped by shop.
import { describe, expect, it } from 'vitest';
import { groupTestUsers, landing, onlyPlace } from '../apps/web/src/lib/entry.ts';
import type { MyContext } from '../apps/web/src/lib/types.ts';

const me = (slugs: string[], is_admin = false): MyContext => ({
  email: 'x@example.test',
  is_admin,
  shops: slugs.map((slug) => ({ slug, name: slug, role: 'barber', status: 'active' })),
});

describe('landing after signing in', () => {
  it('goes straight to the only place there is', () => {
    expect(landing(me(['a']), null)).toBe('/panel/a');
    expect(landing(me([], true), null)).toBe('/admin');
    expect(onlyPlace(me(['a']))).toBe('/panel/a');
  });
  it('opens the last shop used when there are several', () => {
    expect(landing(me(['a', 'b']), 'b')).toBe('/panel/b');
    expect(landing(me(['a', 'b']), null)).toBe('/');
    expect(onlyPlace(me(['a', 'b']))).toBeNull();
  });
  it('ignores the last shop of somebody else who used this phone', () => {
    expect(landing(me(['a', 'b']), 'c')).toBe('/');
    expect(landing(me(['a']), 'c')).toBe('/panel/a');
  });
  it('lets an admin who also works in a shop choose', () => {
    expect(landing(me(['a'], true), null)).toBe('/admin');
    expect(landing(me(['a'], true), 'a')).toBe('/panel/a');
    expect(onlyPlace(me(['a'], true))).toBeNull();
  });
  it('shows the start page to somebody without a shop', () => {
    expect(landing(me([]), 'a')).toBe('/');
    expect(onlyPlace(me([]))).toBeNull();
  });
});

describe('demo users', () => {
  it('are grouped by shop, the owner first, and each one once per shop', () => {
    const shop = (slug: string, role: 'owner' | 'barber') => ({ slug, shop: slug.toUpperCase(), role });
    const groups = groupTestUsers([
      { email: 'barber@x', is_admin: false, shops: [shop('b', 'barber'), shop('a', 'barber')] },
      { email: 'owner@x', is_admin: false, shops: [shop('a', 'owner')] },
      { email: 'admin@x', is_admin: true, shops: [] },
      { email: 'nobody@x', is_admin: false, shops: [] },
    ]);
    expect(groups.shops).toEqual([
      { slug: 'a', name: 'A', people: [{ email: 'owner@x', role: 'owner' }, { email: 'barber@x', role: 'barber' }] },
      { slug: 'b', name: 'B', people: [{ email: 'barber@x', role: 'barber' }] },
    ]);
    expect(groups.others).toEqual([{ email: 'admin@x', is_admin: true }, { email: 'nobody@x', is_admin: false }]);
  });
});
