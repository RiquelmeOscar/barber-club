// Printable card (docs/03). Every measure is in `u` = width / 100, so the preview and the
// 300 dpi file come from the same code. Colors are fixed: the card is always printed on white.
import qrcode from 'qrcode-generator';
import { money } from './format.ts';
import type { PublicShop } from './types.ts';

export const CARD_SIZES = {
  A5: { width: 1748, height: 2480, label: 'A5 (148 × 210 mm)' },
  A6: { width: 1240, height: 1748, label: 'A6 (105 × 148 mm)' },
} as const;
export type CardSize = keyof typeof CARD_SIZES;

export const PLACEHOLDER_BASE_URL = 'https://club.example.com';
const NAVY = '#10213a';
const BLUE = '#1f4f9c';
const GREY = '#56678a';

type Ctx = CanvasRenderingContext2D;
type CardShop = Pick<
  PublicShop,
  'slug' | 'name' | 'tagline' | 'brand_color' | 'pts_per_visit' | 'pts_per_referral' | 'pts_welcome' | 'rewards' | 'services'
>;

/** Destination of the QR, or null when the configured domain is not a valid https address. */
export function cardUrl(baseUrl: string, slug: string): string | null {
  try {
    // Relative to the base folder, so a site under a path (GitHub Pages) keeps it.
    const url = new URL(`b/${slug}?src=qr`, baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`);
    return url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [n >> 16, n >> 8, n].map((v) => {
    const c = (v & 255) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};
/** White or navy, whichever reads better on the given color. */
export const textOn = (background: string) =>
  contrast(background, '#ffffff') >= contrast(background, NAVY) ? '#ffffff' : NAVY;

export function pointRules(shop: CardShop): string[] {
  return [
    shop.pts_per_visit > 0 && `Cada corte +${shop.pts_per_visit} pts`,
    shop.pts_per_referral > 0 && `Amigo que traés +${shop.pts_per_referral} pts`,
    shop.pts_welcome > 0 && `Al anotarte +${shop.pts_welcome} pts`,
  ].filter((rule) => rule !== false);
}

/** Shrinks the text down to half its size and then cuts it, so it never leaves its box. */
export function fitText(g: Ctx, text: string, maxWidth: number, font: (size: number) => string, size: number) {
  let current = size;
  g.font = font(current);
  while (g.measureText(text).width > maxWidth && current > size * 0.5) {
    current = Math.max(size * 0.5, current - size * 0.04);
    g.font = font(current);
  }
  if (g.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length > 1 && g.measureText(`${cut.trimEnd()}…`).width > maxWidth) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

export function drawCard(g: Ctx, shop: CardShop, width: number, height: number, url: string | null): void {
  const u = width / 100;
  const display = (size: number) => `700 ${size}px "Barlow Condensed", "Arial Narrow", sans-serif`;
  const body = (weight: number) => (size: number) => `${weight} ${size}px Barlow, system-ui, sans-serif`;
  const write = (text: string, x: number, y: number, color: string, align: CanvasTextAlign = 'center') => {
    g.fillStyle = color;
    g.textAlign = align;
    g.fillText(text, x * u, y * u);
  };
  const fit = (text: string, maxWidth: number, font: (s: number) => string, size: number) =>
    fitText(g, text, maxWidth * u, font, size * u);

  g.textBaseline = 'alphabetic';
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, width, height);

  // Header
  g.fillStyle = NAVY;
  g.fillRect(0, 0, width, 26 * u);
  g.letterSpacing = `${0.5 * u}px`;
  write(fit((shop.tagline || 'Club de clientes').toUpperCase(), 88, body(600), 3.1), 50, 9, '#cfd3d8');
  g.letterSpacing = '0px';
  write(fit(shop.name, 88, display, 12), 50, 20.5, '#ffffff');

  // Barber pole stripe
  g.save();
  g.beginPath();
  g.rect(0, 26 * u, width, 3.2 * u);
  g.clip();
  const stripes = [shop.brand_color, '#ffffff', BLUE, '#ffffff'];
  for (let i = 0; i < 36; i++) {
    const x = (i - 2) * 3.2 * u;
    g.fillStyle = stripes[i % 4]!;
    g.beginPath();
    g.moveTo(x, 29.2 * u);
    g.lineTo(x + 3.2 * u, 29.2 * u);
    g.lineTo(x + 6.4 * u, 26 * u);
    g.lineTo(x + 3.2 * u, 26 * u);
    g.closePath();
    g.fill();
  }
  g.restore();

  g.font = display(5.6 * u);
  write('ESCANEÁ Y MIRÁ TUS PUNTOS', 50, 38, NAVY);

  // QR
  g.lineWidth = 0.8 * u;
  g.strokeStyle = NAVY;
  g.beginPath();
  g.roundRect(24 * u, 41 * u, 52 * u, 52 * u, 2 * u);
  g.stroke();
  if (url) {
    const qr = qrcode(0, 'Q');
    qr.addData(url);
    qr.make();
    const n = qr.getModuleCount();
    const at = (origin: number, i: number) => Math.round((origin + (46 * i) / n) * u);
    g.fillStyle = NAVY;
    for (let row = 0; row < n; row++)
      for (let col = 0; col < n; col++)
        if (qr.isDark(row, col))
          g.fillRect(at(27, col), at(44, row), at(27, col + 1) - at(27, col), at(44, row + 1) - at(44, row));
  } else {
    g.save();
    g.setLineDash([1.2 * u, 1.2 * u]);
    g.strokeStyle = GREY;
    g.lineWidth = 0.4 * u;
    g.strokeRect(27 * u, 44 * u, 46 * u, 46 * u);
    g.restore();
    g.font = body(500)(3 * u);
    write('Falta configurar el dominio', 50, 66, GREY);
    write('(https://…) para generar el QR', 50, 70, GREY);
  }

  g.font = body(500)(3.1 * u);
  write('1 Escaneá   ·   2 Poné tu teléfono   ·   3 Mirá tus puntos', 50, 97, GREY);

  const rules = pointRules(shop);
  if (rules.length) {
    g.fillStyle = shop.brand_color;
    g.beginPath();
    g.roundRect(5 * u, 101 * u, 90 * u, 9 * u, 4.5 * u);
    g.fill();
    write(fit(rules.join('  ·  '), 84, body(600), 3.9), 50, 106.8, textOn(shop.brand_color));
  }

  // Columns
  g.strokeStyle = '#d5dde9';
  g.lineWidth = 0.3 * u;
  g.beginPath();
  g.moveTo(50 * u, 113 * u);
  g.lineTo(50 * u, 137 * u);
  g.stroke();
  const column = (title: string, left: number, right: number, rows: [string, string][]) => {
    g.font = display(4.4 * u);
    write(title, left, 118, NAVY, 'left');
    g.fillStyle = shop.brand_color;
    g.fillRect(left * u, 119.2 * u, 8 * u, 0.7 * u);
    rows.forEach(([name, value], i) => {
      const y = 124.4 + i * 4.1;
      g.font = body(700)(3.3 * u);
      write(value, right, y, NAVY, 'right');
      const free = right - left - g.measureText(value).width / u - 2;
      write(fit(name, free, body(500), 3.3), left, y, NAVY, 'left');
    });
  };
  const rewards = [...shop.rewards].sort((a, b) => a.cost - b.cost).slice(0, 4);
  column('PREMIOS', 6, 47, rewards.map((r) => [r.name, `${r.cost} pts`]));
  if (!rewards.length) {
    g.font = body(500)(3.3 * u);
    write('Consultá en caja', 6, 124.4, GREY, 'left');
  }
  column('PRECIOS', 53, 94, shop.services.slice(0, 4).map((s) => [s.name, money(s.price)]));

  g.font = body(500)(2.7 * u);
  write('Pedile a tu barbero que te anote en el club', 50, 140.2, GREY);
}
