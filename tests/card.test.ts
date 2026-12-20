import { createCanvas } from '@napi-rs/canvas';
import jsQR from 'jsqr';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { CARD_SIZES, cardUrl, drawCard, fitText, pointRules, textOn, type CardSize } from '../apps/web/src/lib/card.ts';

const shop = {
  slug: 'barberia-a',
  name: 'Barbería A',
  tagline: 'Cortes con historia',
  brand_color: '#c8312b',
  pts_per_visit: 10,
  pts_per_referral: 5,
  pts_welcome: 0,
  rewards: [{ name: 'Corte gratis', cost: 100 }],
  services: [{ name: 'Corte', price: 12000 }],
};

function render(size: CardSize, override: Partial<typeof shop> = {}, baseUrl = 'https://club.example.com') {
  const { width, height } = CARD_SIZES[size];
  const canvas = createCanvas(width, height);
  const g = canvas.getContext('2d') as unknown as CanvasRenderingContext2D;
  const written: string[] = [];
  const fillText = g.fillText.bind(g);
  g.fillText = (text, x, y) => (written.push(text), fillText(text, x, y));
  const data = { ...shop, ...override };
  drawCard(g, data, width, height, cardUrl(baseUrl, data.slug));
  return { png: PNG.sync.read(canvas.toBuffer('image/png')), written };
}
const decode = (png: PNG) => jsQR(new Uint8ClampedArray(png.data), png.width, png.height)?.data;

describe('printable card', () => {
  it.each([
    ['CRD-01', 'A5', 1748, 2480],
    ['CRD-02', 'A6', 1240, 1748],
  ] as const)('%s + CRD-03: %s has the exact size, white paper and a readable QR', (_id, size, width, height) => {
    const { png } = render(size);
    expect([png.width, png.height]).toEqual([width, height]);
    expect([...png.data.subarray(-4)]).toEqual([255, 255, 255, 255]);
    expect(decode(png)).toBe('https://club.example.com/b/barberia-a?src=qr');
  });
  it('CRD-04: long names shrink and then get cut inside their box', () => {
    const g = createCanvas(10, 10).getContext('2d') as unknown as CanvasRenderingContext2D;
    const font = (s: number) => `700 ${s}px sans-serif`;
    const short = fitText(g, 'M'.repeat(12), 900, font, 120);
    expect(short).toBe('M'.repeat(12));
    expect(g.measureText(short).width).toBeLessThanOrEqual(900);
    const cut = fitText(g, 'M'.repeat(40), 880, font, 120);
    expect(cut).toMatch(/^M+…$/);
    expect(g.measureText(cut).width).toBeLessThanOrEqual(880);
  });
  it('CRD-05: without rewards it says so', () =>
    expect(render('A6', { rewards: [] }).written).toContain('Consultá en caja'));
  it('CRD-06: at most 4 rewards and 4 services', () => {
    const { written } = render('A6', {
      rewards: Array.from({ length: 7 }, (_, i) => ({ name: `Premio ${i}`, cost: 10 + i })),
      services: Array.from({ length: 8 }, (_, i) => ({ name: `Servicio ${i}`, price: i })),
    });
    expect(written.filter((t) => t.startsWith('Premio'))).toHaveLength(4);
    expect(written.filter((t) => t.startsWith('Servicio'))).toHaveLength(4);
  });
  it.each(['http://ejemplo.com', '', 'club'])('CRD-07: "%s" gives a warning instead of a QR', (baseUrl) => {
    const { png, written } = render('A6', {}, baseUrl);
    expect(decode(png)).toBeUndefined();
    expect(written).toContain('Falta configurar el dominio');
  });
  it.each([
    ['https://club.example.com', 'https://club.example.com/b/barberia-a?src=qr'],
    ['https://club.example.com/', 'https://club.example.com/b/barberia-a?src=qr'],
    ['https://user.github.io/barber-club', 'https://user.github.io/barber-club/b/barberia-a?src=qr'],
    ['https://user.github.io/barber-club/', 'https://user.github.io/barber-club/b/barberia-a?src=qr'],
  ])('the QR keeps the folder of "%s"', (baseUrl, expected) => {
    expect(cardUrl(baseUrl, 'barberia-a')).toBe(expected);
  });
  it('CRD-08: dark text on light brand colors', () => {
    expect(textOn('#f5e663')).toBe('#10213a');
    expect(textOn('#c8312b')).toBe('#ffffff');
  });
  it('does not mention friends when referrals are off', () =>
    expect(pointRules({ ...shop, pts_per_referral: 0 })).toEqual(['Cada corte +10 pts']));
});
