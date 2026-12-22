import { expect, test, type Page } from '@playwright/test';
import { signIn } from './helpers.ts';

// The examples have a request of Lucas and an appointment of Martina on the next working day.
const nav = (page: Page) => page.getByRole('navigation', { name: 'Secciones del panel' });
const waiting = (page: Page) => page.getByRole('region', { name: 'Por aceptar' });

/** Joaquín asks for the last free time of the second day, with anyone. */
async function ask(page: Page) {
  await page.goto('b/barberia-a');
  await page.getByRole('link', { name: 'Pedir turno' }).click();
  await page.getByRole('button', { name: /^Corte\s*30 min/ }).click();
  await page.getByRole('group', { name: 'Día' }).getByRole('button').nth(1).click();
  await page.getByRole('group', { name: 'Horario' }).getByRole('button').last().click();
  await page.getByLabel('Tu teléfono').fill('11 5555-0103');
}

test('TUR-15: a customer asks, the owner accepts and the customer sees it', async ({ page, context }) => {
  await ask(page);
  await page.getByRole('button', { name: 'Pedir turno' }).dblclick(); // TUR-16
  await expect(page.getByRole('heading', { name: 'Pedido enviado' })).toBeVisible();
  await page.getByRole('link', { name: 'Ver mis turnos' }).click();
  const mine = page.getByRole('list', { name: 'Tus turnos' });
  await expect(mine.getByText('Esperando respuesta')).toHaveCount(1);

  const owner = await context.newPage();
  await signIn(owner, 'Dueño');
  await nav(owner).getByRole('link', { name: 'Turnos 2 por aceptar' }).click();
  await expect(waiting(owner).getByRole('listitem')).toHaveCount(2);
  await waiting(owner).getByRole('button', { name: 'Aceptar: Joaquín' }).click();
  await expect(owner.getByText('Turno confirmado para Joaquín')).toBeVisible();
  await expect(waiting(owner).getByRole('listitem')).toHaveCount(1);

  await page.reload();
  await expect(mine.getByText('Confirmado')).toBeVisible();
});

test('TUR-16: a double tap on Aceptar answers one request, not the next one', async ({ page, context }) => {
  await ask(page);
  await page.getByRole('button', { name: 'Pedir turno' }).click();
  await expect(page.getByRole('heading', { name: 'Pedido enviado' })).toBeVisible();
  const owner = await context.newPage();
  await signIn(owner, 'Dueño');
  await owner.goto('panel/barberia-a/turnos');
  await expect(waiting(owner).getByRole('listitem')).toHaveCount(2);
  const box = (await waiting(owner).getByRole('button', { name: /^Aceptar/ }).first().boundingBox())!;
  await owner.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2, { delay: 60 });
  await expect(waiting(owner).getByRole('listitem')).toHaveCount(1);
  await owner.waitForTimeout(800);
  await expect(waiting(owner).getByRole('listitem')).toHaveCount(1);
});

test('somebody outside the club is told how to join, and nothing is kept', async ({ page }) => {
  await ask(page);
  await page.getByLabel('Tu teléfono').fill('11 5555-0999');
  await page.getByRole('button', { name: 'Pedir turno' }).click();
  await expect(page.getByRole('alert')).toContainText('Pedile a tu barbero que te anote');
  expect(await page.evaluate(() => localStorage.getItem('barber-club-turnos-barberia-a'))).toBeNull();
});

test('the owner books, is warned outside hours, and cancels', async ({ page }) => {
  await signIn(page, 'Dueño');
  await nav(page).getByRole('link', { name: /^Turnos/ }).click();
  await page.getByRole('link', { name: 'Anotar turno' }).click();
  await page.getByRole('searchbox', { name: 'Cliente' }).fill('mart');
  await page.getByRole('button', { name: /^Martina/ }).click();
  const day = await page.getByLabel('Día', { exact: true }).inputValue();
  const next = new Date(`${day}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 7);
  await page.getByLabel('Día', { exact: true }).fill(next.toISOString().slice(0, 10));
  await page.getByLabel('Hora', { exact: true }).fill('23:00');
  await page.getByRole('button', { name: 'Anotar turno' }).click();
  await expect(page.getByRole('alert')).toContainText('¿Lo anotás igual?');
  await page.getByRole('button', { name: 'Anotar igual' }).click();
  await expect(page.getByText('Turno anotado para Martina')).toBeVisible();

  await page.getByRole('button', { name: /^23:00 Martina/ }).click();
  await expect(page.getByRole('link', { name: 'Ir a la ficha' })).toHaveCSS('border-top-width', '1px'); // a button, not loose text
  await page.getByRole('button', { name: 'Cancelar turno' }).click();
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: 'Sí, cancelar' }).click();
  await expect(page.getByText('Turno cancelado')).toBeVisible();
  await expect(page.getByRole('button', { name: /^23:00 Martina/ })).toHaveCount(0);
});

test('the owner blocks a day and frees it', async ({ page }) => {
  await signIn(page, 'Dueño');
  await page.goto('panel/barberia-a/turnos/bloquear');
  await page.getByRole('button', { name: 'Bloquear', exact: true }).click();
  await expect(page.getByText(/^Horario bloqueado/)).toBeVisible();
  await page.getByRole('button', { name: /Bloqueado/ }).click();
  await page.getByRole('button', { name: 'Quitar bloqueo' }).click();
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: 'Sí, quitar' }).click();
  await expect(page.getByText('Horario liberado')).toBeVisible();
  await expect(page.getByRole('button', { name: /Bloqueado/ })).toHaveCount(0);
});

test('hours are loaded, copied and kept', async ({ page }) => {
  await signIn(page, 'Dueño');
  await page.goto('panel/barberia-a/local/horarios');
  await page.getByLabel('De quién').selectOption({ label: 'Dueño A' });
  const monday = page.getByRole('region', { name: 'Lunes' });
  await monday.getByLabel('Desde').fill('09:00');
  await page.getByRole('button', { name: 'Copiar el lunes a los demás días' }).click();
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('Horarios guardados')).toBeVisible();
  await page.reload();
  await page.getByLabel('De quién').selectOption({ label: 'Dueño A' });
  await expect(page.getByRole('region', { name: 'Domingo' }).getByLabel('Desde')).toHaveValue('09:00');
});

test('a barber looks at the agenda and cannot change it', async ({ page }) => {
  await signIn(page, 'Barbero');
  await nav(page).getByRole('link', { name: 'Turnos' }).click();
  await expect(page.getByRole('group', { name: 'De quién' }).getByRole('button', { name: 'Barbero A' })).toHaveAttribute('aria-pressed', 'true');
  for (const name of [/^Aceptar/, /^Rechazar/]) await expect(page.getByRole('button', { name })).toHaveCount(0);
  for (const name of ['Anotar turno', 'Bloquear horario']) await expect(page.getByRole('link', { name })).toHaveCount(0);
});
