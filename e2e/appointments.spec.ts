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
  const days = page.getByRole('group', { name: 'Día' }).getByRole('button', { name: /libre/ });
  await expect(days.first()).toBeVisible();
  // The examples start on the next working day, which may be the last one of its week.
  if ((await days.count()) > 1) await days.nth(1).click();
  await page.getByRole('group', { name: 'Tarde' }).getByRole('button').last().click();
  await page.getByLabel('Tu teléfono').fill('11 5555-0103');
}

test('TUR-15: a customer asks, the owner accepts and the customer sees it', async ({ page, context }) => {
  await ask(page);
  await page.getByRole('button', { name: /^Pedir \S+ \d+ · \d\d:\d\d$/ }).dblclick(); // TUR-16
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
  await page.getByRole('button', { name: /^Pedir \S+ \d+ · \d\d:\d\d$/ }).click();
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
  await page.getByRole('button', { name: /^Pedir \S+ \d+ · \d\d:\d\d$/ }).click();
  await expect(page.getByRole('alert')).toContainText('Pedile a tu barbero que te anote');
  expect(await page.evaluate(() => localStorage.getItem('barber-club-turnos-barberia-a'))).toBeNull();
});

test('the owner books, is warned outside hours, and cancels', async ({ page }) => {
  await signIn(page, 'Dueño');
  await nav(page).getByRole('link', { name: /^Turnos/ }).click();
  await page.getByRole('link', { name: 'Anotar turno' }).click();
  await page.getByRole('searchbox', { name: 'Cliente' }).fill('mart');
  await page.getByRole('button', { name: /^Martina/ }).click();
  const day = page.getByRole('group', { name: 'Día' });
  await page.getByRole('button', { name: /Elegir otro mes/ }).click();
  await page.getByRole('button', { name: 'Mes siguiente' }).click();
  await day.getByRole('button', { name: /^\S+ 15 de / }).click();
  await page.getByLabel('Hora', { exact: true }).fill('23:00');
  await page.getByRole('button', { name: 'Anotar turno' }).click();
  await expect(page.getByRole('alert')).toContainText('¿Lo anotás igual?');
  await page.getByRole('button', { name: 'Anotar igual' }).click();
  await expect(page.getByText('Turno anotado para Martina')).toBeVisible();

  // Back in the agenda, on the day of the appointment.
  await expect(day.getByRole('button', { pressed: true })).toHaveAccessibleName(/^\S+ 15 de \S+, 1 turno$/);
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
  await expect(page.getByLabel('De quién').locator('option:checked')).toHaveText('Barbero A');
  for (const name of [/^Aceptar/, /^Rechazar/]) await expect(page.getByRole('button', { name })).toHaveCount(0);
  for (const name of ['Anotar turno', 'Bloquear']) await expect(page.getByRole('link', { name })).toHaveCount(0);
});

/** Blocks the whole shop on a day of next month, to have something far away in the agenda. */
async function blockFarDay(page: Page) {
  const far = new Date();
  far.setMonth(far.getMonth() + 1, 15);
  const iso = `${far.getFullYear()}-${String(far.getMonth() + 1).padStart(2, '0')}-15`;
  await page.goto('panel/barberia-a/turnos/bloquear');
  await page.getByLabel('Desde el día').fill(iso);
  await page.getByRole('button', { name: 'Bloquear', exact: true }).click();
  await expect(page.getByText(/^Horario bloqueado/)).toBeVisible();
}

test('the agenda lists every coming day, and the calendar goes to one of them', async ({ page }) => {
  await signIn(page, 'Dueño');
  await blockFarDay(page);
  await page.goto('panel/barberia-a/turnos');
  const agenda = page.getByRole('region', { name: 'Agenda' });
  // Today, the day of the examples and the far one, all in the same list.
  await expect(agenda.getByRole('heading', { name: /^Hoy/ })).toBeVisible();
  await expect(agenda.getByText('Martina')).toBeAttached();
  await expect(agenda.getByRole('button', { name: /Bloqueado/ })).toBeAttached();

  await page.getByRole('button', { name: /Elegir otro mes/ }).click();
  await page.getByRole('button', { name: 'Mes siguiente' }).click();
  await page.getByRole('group', { name: 'Día' }).getByRole('button', { name: /^\S+ 15 de / }).click();
  await expect(agenda.getByRole('button', { name: /Bloqueado/ })).toBeInViewport();
  await page.getByRole('button', { name: 'Hoy', exact: true }).click();
  await expect(agenda.getByRole('heading', { name: /^Hoy/ })).toBeInViewport();
});

test('the day and the person chosen are kept after looking at a customer', async ({ page }) => {
  await signIn(page, 'Dueño');
  await nav(page).getByRole('link', { name: /^Turnos/ }).click();
  await page.getByLabel('De quién').selectOption({ label: 'Barbero A' });
  await page.getByRole('button', { name: /^11:00 Martina/ }).click();
  await page.getByRole('link', { name: 'Ir a la ficha' }).click();
  await expect(page.getByRole('heading', { name: 'Martina', level: 2 })).toBeVisible();
  await page.goBack();
  await expect(page.getByLabel('De quién').locator('option:checked')).toHaveText('Barbero A');
  await expect(page.getByRole('button', { name: /^11:00 Martina/ })).toBeInViewport();
});

test('turning the phone keeps the week in sight', async ({ page }) => {
  await signIn(page, 'Dueño');
  await page.goto('panel/barberia-a/turnos');
  const today = page.getByRole('group', { name: 'Día' }).getByRole('button', { pressed: true });
  await expect(today).toBeInViewport();
  for (const width of [844, 1280, 360]) {
    await page.setViewportSize({ width, height: 700 });
    await page.waitForTimeout(300);
    await expect(today).toBeInViewport();
  }
});

test('days already gone can be looked at', async ({ page }) => {
  await signIn(page, 'Dueño');
  await page.goto('panel/barberia-a/turnos');
  await page.getByRole('button', { name: /Elegir otro mes/ }).click();
  await page.getByRole('button', { name: 'Mes anterior' }).click();
  await page.getByRole('group', { name: 'Día' }).getByRole('button', { name: /^\S+ 10 de / }).click();
  await expect(page.getByRole('region', { name: 'Agenda' }).getByRole('heading').first()).toHaveText(/10/);
});
