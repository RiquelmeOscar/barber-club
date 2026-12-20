import { describe, expect, it } from 'vitest';
import { formatPhone, normalizePhone, progress, settingsSchema } from '../packages/shared/src/index.ts';

describe('phones', () => {
  it.each([
    ['PH-01', '11 5555 1234', '+5491155551234'],
    ['PH-02', '011 15 5555-1234', '+5491155551234'],
    ['PH-03', '+54 9 11 5555 1234', '+5491155551234'],
    ['PH-04: same customer as the mobile', '+54 11 5555 1234', '+5491155551234'],
    ['other area with 15', '0351 15 555 1234', '+5493515551234'],
    ['other area', '351 555 1234', '+5493515551234'],
    ['PH-07', '+598 99 123 456', '+59899123456'],
  ])('%s', (_id, input, expected) => expect(normalizePhone(input)).toBe(expected));

  it.each(['5555-1234', '15 5555 1234', 'abc', '', '12345', '0800 555 1234'])('PH-05 / PH-06: rejects "%s"', (input) =>
    expect(normalizePhone(input)).toBeNull(),
  );

  it('is stable: normalizing twice gives the same value', () => {
    const once = normalizePhone('11 5555 1234')!;
    expect(normalizePhone(once)).toBe(once);
  });
  it('formats for reading', () => {
    expect(formatPhone('+5491155551234')).toBe('11 5555-1234');
    expect(formatPhone(null)).toBe('');
  });
});

describe('progress', () => {
  const rewards = [
    { name: 'Corte gratis', cost: 100 },
    { name: 'Descuento', cost: 50 },
  ];
  it('PT-03: 45 points need 5 more for the cheapest', () =>
    expect(progress(45, rewards)).toEqual({ next: { name: 'Descuento', missing: 5 }, percent: 90 }));
  it('PT-04: 120 points reach everything', () => expect(progress(120, rewards)).toEqual({ next: null, percent: 100 }));
  it('exactly 50 points reach the first one', () => expect(progress(50, rewards)?.next?.missing).toBe(50));
  it('PT-05: no rewards, no progress', () => expect(progress(10, [])).toBeNull());
});

describe('settings', () => {
  const valid = {
    name: 'Barbería A', tagline: '', brand_color: '#c8312b', pts_per_visit: 10, pts_per_referral: 5,
    pts_welcome: 0, visit_cooldown_minutes: 120, rewards: [], services: [],
  };
  it('accepts a shop without rewards', () => expect(settingsSchema.safeParse(valid).success).toBe(true));
  it('explains the allowed range', () =>
    expect(settingsSchema.safeParse({ ...valid, pts_per_visit: 2000 }).error?.issues[0]?.message).toBe(
      'Usá un número entre 0 y 1000.',
    ));
  it('explains an empty number', () =>
    expect(settingsSchema.safeParse({ ...valid, pts_per_visit: Number.NaN }).error?.issues[0]?.message).toBe(
      'Usá un número entre 0 y 1000.',
    ));
  it('rejects bad colors', () => expect(settingsSchema.safeParse({ ...valid, brand_color: 'rojo' }).success).toBe(false));
});
