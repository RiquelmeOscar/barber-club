import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { signIn } from './helpers.ts';

// The mechanical checks of the barber-club-ux-movil skill (scripts/revisar-movil.js) on every
// panel screen and on the customer page, with a shop name and a customer name of 40 letters.
const script = readFileSync(new URL('../.claude/skills/barber-club-ux-movil/scripts/revisar-movil.js', import.meta.url), 'utf8')
  .split('\n')
  .filter((line) => !line.startsWith('//'))
  .join('\n')
  .trim()
  .replace(/;$/, '');

const SHOP = 'Barbería de los Hermanos Fernández Rueda';
const CUSTOMER = 'Maximiliano Bartolomé Etcheverry Gutiérr';
const SIZES = [{ width: 390, height: 844 }, { width: 360, height: 640 }];

async function check(page: Page, screen: string) {
  for (const size of SIZES) {
    await page.setViewportSize(size);
    await page.getByText(/^Cargando/).first().waitFor({ state: 'hidden' });
    const result = await page.evaluate(script);
    expect(result, `${screen} at ${size.width}×${size.height}`).toMatchObject({ ok: true });
  }
}

test.skip(({ viewport }) => (viewport?.width ?? 0) >= 900, 'Phone sizes only');

test('panel and customer page pass the mobile checks with long names', async ({ page }) => {
  test.setTimeout(120_000);
  expect(SHOP).toHaveLength(40);
  expect(CUSTOMER).toHaveLength(40);
  await signIn(page, 'Dueño');
  await page.goto('panel/barberia-a/local/datos');
  await page.getByLabel('Nombre', { exact: true }).fill(SHOP);
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('heading', { name: 'Mi local', level: 2 })).toBeVisible();

  await page.goto('panel/barberia-a');
  await check(page, 'Caja');
  await page.getByRole('searchbox').fill('11 5555-0400');
  await page.getByRole('button', { name: /^Anotar a / }).click();
  await check(page, 'Anotar');
  await page.getByLabel('Nombre', { exact: true }).fill(CUSTOMER);
  await page.getByRole('checkbox', { name: /guarde su nombre y teléfono/ }).check();
  await page.getByRole('button', { name: /^Anotar en el club/ }).click();
  await expect(page.getByRole('heading', { name: CUSTOMER, level: 2 })).toBeVisible();
  await check(page, 'Ficha');

  const screens: [string, string][] = [
    ['turnos', 'Turnos'], ['turnos/nuevo', 'Anotar turno'], ['turnos/bloquear', 'Bloquear horario'], ['local/horarios', 'Horarios'],
    ['actividad', 'Actividad reciente'], ['local', 'Mi local'], ['local/precios', 'Servicios y precios'],
    ['local/premios', 'Premios'], ['local/puntos', 'Puntos'], ['local/datos', 'Datos del local'],
    ['local/equipo', 'Equipo'], ['local/pausa', 'Pausar el club'],
  ];
  for (const [path, heading] of screens) {
    await page.goto(`panel/barberia-a/${path}`);
    await expect(page.getByRole('heading', { name: heading, level: 2 })).toBeVisible();
    await check(page, heading);
  }

  await page.goto('b/barberia-a');
  await page.getByLabel('Tu teléfono').fill('11 5555-0400');
  await page.getByRole('button', { name: 'Ver mis puntos' }).click();
  await expect(page.getByText(`Hola, ${CUSTOMER}`)).toBeVisible();
  await check(page, 'Página del cliente');

  await page.getByRole('link', { name: 'Pedir turno' }).click();
  await page.getByRole('button', { name: /^Corte\s*30 min/ }).click();
  await expect(page.getByRole('group', { name: 'Horario' })).toBeVisible();
  await check(page, 'Pedir turno');
});
