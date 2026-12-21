import { expect, test } from '@playwright/test';
import { addCustomer, openCustomer, signIn } from './helpers.ts';

// P1, P3 and P4 of design-system/AUDIT.md.
test.describe('focus after moving inside the panel (P3)', () => {
  test('opening a customer focuses their name', async ({ page }) => {
    await signIn(page, 'Barbero');
    await openCustomer(page, 'Lucas', 'Lucas');
    await expect(page.getByRole('heading', { name: 'Lucas', level: 2 })).toBeFocused();
  });

  test('changing section focuses the section heading', async ({ page }) => {
    await signIn(page, 'Dueño');
    await page.getByRole('navigation', { name: 'Secciones del panel' }).getByRole('link', { name: 'Actividad' }).click();
    await expect(page.getByRole('heading', { name: 'Actividad reciente', level: 2 })).toBeFocused();
    await page.getByRole('navigation', { name: 'Secciones del panel' }).getByRole('link', { name: 'Mi local' }).click();
    await expect(page.getByRole('heading', { name: 'Mi local', level: 2 })).toBeFocused();
  });

  test('signing a customer up keeps the focus on the name field', async ({ page }) => {
    await signIn(page, 'Barbero');
    await page.getByRole('searchbox').fill('11 5555-0300');
    await page.getByRole('button', { name: /^Anotar a / }).click();
    await expect(page.getByLabel('Nombre', { exact: true })).toBeFocused();
  });
});

test.describe('headings (P4)', () => {
  test('a full page message is the page heading', async ({ page }) => {
    await page.goto('no-existe');
    await expect(page.getByRole('heading', { name: 'No encontramos esa página', level: 1 })).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  });

  test('empty states have a heading and the panel keeps one h1', async ({ page }) => {
    await signIn(page, 'Barbero');
    await page.getByRole('searchbox').fill('Zzz');
    await expect(page.getByRole('heading', { name: 'No encontramos a nadie' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  });
});

test.describe('cashier on a wide screen (P1)', () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) < 900, 'Only wide screens show the list beside the customer');

  test('a long list scrolls inside its column, not the page', async ({ page }) => {
    test.setTimeout(120_000);
    await signIn(page, 'Barbero');
    for (let i = 10; i < 22; i++) await addCustomer(page, `11 5555-02${i}`, `Cliente ${i}`);
    await page.getByRole('navigation', { name: 'Secciones del panel' }).getByRole('link', { name: 'Caja' }).click();
    await page.getByRole('searchbox').fill('');
    // 3 sample customers + 12 new ones: measure only once the whole list is there.
    await expect(page.locator('.duo .menu li')).toHaveCount(15);
    const sizes = await page.evaluate(() => ({
      page: document.documentElement.scrollHeight,
      viewport: window.innerHeight,
      list: document.querySelector('.duo > :first-child')!.getBoundingClientRect().bottom,
    }));
    expect(sizes.page).toBeLessThanOrEqual(sizes.viewport);
    expect(sizes.list).toBeLessThanOrEqual(sizes.viewport);
  });
});
