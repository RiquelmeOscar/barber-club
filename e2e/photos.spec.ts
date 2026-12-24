import { expect, test, type Page } from '@playwright/test';
import { signIn } from './helpers.ts';

const shot = (page: Page) => page.locator('.scene .shot').evaluate((el) => getComputedStyle(el).backgroundImage);
const loaded = (page: Page) => page.evaluate(() => performance.getEntriesByType('resource').map((r) => r.name).filter((n) => n.endsWith('.webp')));

for (const [path, photo] of [['.', 'lamps'], ['login', 'wall'], ['b/barberia-a', 'mirror'], ['b/barberia-a/turno', 'chair']] as const) {
  test(`${path} shows its own photo and downloads only that size`, async ({ page }, info) => {
    await page.goto(path);
    await expect(page.locator('.scene')).toHaveClass(new RegExp(photo));
    const wide = info.project.name === 'desktop';
    expect(await shot(page)).toMatch(wide ? new RegExp(`/${photo}-wide-`) : new RegExp(`/${photo}-(?!wide)`));
    await expect.poll(async () => (await loaded(page)).length).toBeGreaterThan(0);
    expect((await loaded(page)).every((name) => name.includes('-wide') === wide)).toBe(true);
  });
}

test('the mirror light takes the color of the shop', async ({ page }) => {
  await page.goto('b/barberia-a');
  expect(await page.locator('.glow').evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(240, 128, 47)');
});

test('on a wide screen the photo is the background of the page, in both themes', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    await page.goto('b/barberia-a');
    await expect(page.getByLabel('Tu teléfono')).toBeVisible();
    expect(await page.locator('.scene').boundingBox()).toEqual({ x: 0, y: 0, width: 1280, height: 800 });
    // Loose text sits on the photo, which is dark in both themes. Text in a card follows the theme.
    const color = (name: string) => page.getByRole('heading', { name }).evaluate((el) => getComputedStyle(el).color);
    expect(await color('Precios')).toBe('rgb(248, 244, 240)');
    expect(await color('Mis puntos')).toBe(colorScheme === 'light' ? 'rgb(27, 24, 22)' : 'rgb(245, 242, 239)');
  }
});

test('each section of the panel has its own photo behind the page, on the phone too', async ({ page }, info) => {
  await signIn(page, 'Dueño');
  await expect(page.getByRole('searchbox')).toBeVisible();
  const file = (photo: string) => new RegExp(info.project.name === 'desktop' ? `/${photo}-soft-` : `/${photo}-(?!wide|soft)`);
  await expect.poll(() => shot(page)).toMatch(file('mirror'));
  for (const [section, photo] of [['Turnos', 'chair'], ['Actividad', 'tools'], ['Mi local', 'wall']] as const) {
    await page.getByRole('navigation', { name: 'Secciones del panel' }).getByRole('link', { name: section }).click();
    await expect.poll(() => shot(page)).toMatch(file(photo));
  }
  expect(await page.locator('.scene').boundingBox()).toEqual({ x: 0, y: 0, ...page.viewportSize()! });
});

test('in the panel, loose text is written for the photo and cards keep the theme', async ({ page }) => {
  await signIn(page, 'Dueño');
  await expect(page.locator('.menu a').first()).toBeVisible();
  const color = (selector: string) => page.locator(selector).first().evaluate((el) => getComputedStyle(el).color);
  for (const [colorScheme, card] of [['light', 'rgb(27, 24, 22)'], ['dark', 'rgb(245, 242, 239)']] as const) {
    await page.emulateMedia({ colorScheme });
    await expect.poll(() => color('.menu a')).toBe(card);
    expect(await color('form label')).toBe('rgb(248, 244, 240)');
  }
});
