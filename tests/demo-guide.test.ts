// The demo guide lists real sample data: every email and phone it shows must exist in the seed.
import { normalizePhone } from '../packages/shared/src/index.ts';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DEMO_GUIDE, guideQrUrl } from '../apps/web/src/lib/demo-guide.ts';

const seed = readFileSync(new URL('../supabase/seed.sql', import.meta.url), 'utf8');

describe('demo guide', () => {
  it('offers owner, barber and customer, in that order, before anything else', () => {
    expect(DEMO_GUIDE.slice(0, 3).map((p) => p.role)).toEqual(['owner', 'barber', 'customer']);
  });

  it('only shows emails that exist in the sample data', () => {
    const emails = DEMO_GUIDE.flatMap((p) => (p.enter.kind === 'email' ? [p.enter.email] : []));
    expect(emails.length).toBeGreaterThanOrEqual(3);
    for (const email of emails) expect(seed).toContain(`'${email}'`);
  });

  it('only shows phones of customers of that shop in the sample data', () => {
    const customer = DEMO_GUIDE.find((p) => p.role === 'customer')!;
    expect(customer.enter.kind).toBe('phone');
    if (customer.enter.kind !== 'phone') return;
    expect(customer.enter.phones.length).toBeGreaterThan(0);
    for (const { phone, name } of customer.enter.phones) {
      const e164 = normalizePhone(phone);
      expect(e164).toBeTruthy();
      expect(seed).toMatch(new RegExp(`'${e164!.replace('+', '\\+')}', '${name}'`));
    }
  });

  it('gives each profile something concrete to try', () => {
    for (const p of DEMO_GUIDE) expect(p.tries.length).toBeGreaterThan(0);
  });

  it('points the QR to the customer page of this same site', () => {
    expect(guideQrUrl('https://riquelmeoscar.github.io/barber-club', 'barberia-a')).toBe('https://riquelmeoscar.github.io/barber-club/b/barberia-a');
    expect(guideQrUrl('http://127.0.0.1:5173', 'barberia-a')).toBe('http://127.0.0.1:5173/b/barberia-a');
  });
});
