import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Contrast of the design tokens (design-system/DESIGN_TOKENS.md, section 2), in both themes.
const css = readFileSync(new URL('../apps/web/src/styles/tokens.css', import.meta.url), 'utf8');

function block(source: string): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const [, name, value] of source.matchAll(/--([\w-]+):\s*([^;]+);/g)) vars[name!] = value!.trim();
  return vars;
}

const darkStart = css.indexOf('@media (prefers-color-scheme: dark)');
const light = block(css.slice(0, darkStart));
const themes = { light, dark: { ...light, ...block(css.slice(darkStart)) } };

function luminance(hex: string): number {
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!match) throw new Error(`Not a 6-digit hex color: ${hex}`);
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(match[1]!.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function resolve(vars: Record<string, string>, token: string): string {
  if (token.startsWith('#')) return token;
  let value = vars[token];
  for (let i = 0; value?.startsWith('var(--') && i < 5; i++) value = vars[value.slice(6, -1)];
  if (!value) throw new Error(`Missing token --${token}`);
  return value;
}

function ratio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

const TEXT = 4.5;
const CONTROL = 3;
// [foreground, background, minimum]
const PAIRS: [string, string, number][] = [
  ['ink', 'bg', TEXT], ['ink', 'surface', TEXT], ['ink', 'field', TEXT],
  ['muted', 'bg', TEXT], ['muted', 'surface', TEXT], ['muted', 'field', TEXT],
  ['placeholder', 'field', TEXT],
  ['accent', 'bg', TEXT], ['accent', 'surface', TEXT], ['accent', 'accent-wash', TEXT],
  // Both ends of the button gradient.
  ['accent-ink', 'accent-fill', TEXT], ['accent-ink', 'accent-fill-end', TEXT],
  // Red is only for errors, losses and what cannot be undone: never the accent.
  ['danger', 'bg', TEXT], ['danger', 'surface', TEXT], ['danger-ink', 'danger-fill', TEXT],
  ['ok', 'surface', TEXT], ['ok', 'ok-wash', TEXT], ['ok-ink', 'ok', TEXT],
  ['warn', 'warn-bg', TEXT], ['ink', 'warn-bg', TEXT],
  ['on-night', 'night', TEXT], ['on-night-muted', 'night', TEXT], ['on-night-accent', 'night', TEXT],
  ['toast-ink', 'toast', TEXT], ['toast-ink', 'toast-error', TEXT], ['toast-ok', 'toast', CONTROL],
  ['ink', 'hover', TEXT], ['ink', 'ok-wash', TEXT], ['muted', 'ok-wash', TEXT],
  ['field-line', 'field', CONTROL], ['field-line', 'surface', CONTROL],
  ['focus', 'bg', CONTROL], ['focus', 'surface', CONTROL], ['focus', 'field', CONTROL],
  ['on-night-focus', 'night', CONTROL],
];

describe('design tokens', () => {
  for (const [theme, vars] of Object.entries(themes)) {
    it.each(PAIRS)(`${theme}: --%s on --%s reaches %s:1`, (fg, bg, min) => {
      expect(ratio(resolve(vars, fg), resolve(vars, bg))).toBeGreaterThanOrEqual(min);
    });
  }
});

describe('app.css', () => {
  const app = readFileSync(new URL('../apps/web/src/styles/app.css', import.meta.url), 'utf8');

  it('takes every color from tokens.css', () => {
    expect(app.match(/#[0-9a-f]{3,8}\b|rgba?\(/gi) ?? []).toEqual([]);
  });

  // Scales of DESIGN_TOKENS.md, sections 3 to 5. A declaration breaks them when it writes a length
  // of its own; calc() may still combine tokens. Layout sizes (heights, offsets) are not scales.
  const declarations = (property: RegExp) =>
    [...app.matchAll(/(?<=[{;]\s*)([a-z-]+)\s*:\s*([^;}]+)/g)]
      .filter(([, name]) => property.test(name!))
      .map(([, name, value]) => `${name}: ${value!.trim()}`);
  const ownLength = /(?<![\w-])-?\d*\.?\d+(px|rem|em)\b/;

  it.each([
    ['type sizes', /^font(-size)?$/],
    ['spacing', /^(gap|row-gap|column-gap|padding(-[a-z]+)?|margin(-[a-z]+)?)$/],
    ['radii', /^border(-[a-z]+)*-radius$/],
  ])('takes %s from the scale', (_, property) => {
    expect(declarations(property).filter((d) => ownLength.test(d.replace(/env\([^)]*\)/g, '')))).toEqual([]);
  });

  it('takes the stacking order from tokens', () => {
    expect(declarations(/^z-index$/).filter((d) => !d.includes('var(--z-'))).toEqual([]);
  });

  // ANIMATION_GUIDELINES.md: durations come from tokens, so reduced motion turns them all off.
  it('takes every duration from tokens', () => {
    const timed = declarations(/^(transition|animation)(-[a-z]+)?$/).filter((d) => !/: none$/.test(d));
    expect(timed.length).toBeGreaterThan(0);
    expect(timed.filter((d) => /(?<![\w-])\d*\.?\d+m?s\b/.test(d))).toEqual([]);
  });
});

describe('motion tokens', () => {
  const reduced = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
  const durations = Object.keys(light).filter((name) => name.startsWith('dur'));

  it('defines the durations of ANIMATION_GUIDELINES.md', () => {
    expect(durations.sort()).toEqual(['dur', 'dur-fast', 'dur-highlight']);
  });

  it('turns every duration off with reduced motion', () => {
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    for (const name of durations) expect(reduced).toMatch(new RegExp(`--${name}:\\s*0ms`));
  });
});
