import { test, type Page } from '@playwright/test';
import { openCustomer, signIn } from './helpers.ts';

const prefix = process.env.SHOT ?? 'antes';
const dir = 'design-system/assets/screenshots';
const PHONE = { width: 390, height: 844 };
const PC = { width: 1280, height: 800 };

async function shot(page: Page, name: string, scheme: 'light' | 'dark' = 'light') {
  await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
  await page.getByText(/^Cargando/).first().waitFor({ state: 'hidden' });
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${dir}/${prefix}-${name}-${scheme === 'light' ? 'claro' : 'oscuro'}.jpg`, quality: 80, type: 'jpeg' });
}

test('customer page', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto('b/barberia-a');
  await shot(page, 'cliente-primera-movil');
  await page.getByLabel('Tu teléfono').fill('11 5555-0102');
  await page.getByRole('button', { name: 'Ver mis puntos' }).click();
  await page.getByText('Hola, Martina').waitFor();
  await page.reload();
  await page.getByText('Hola, Martina').waitFor();
  await shot(page, 'cliente-vuelve-movil');
  await shot(page, 'cliente-vuelve-movil', 'dark');
});

test('cashier and customer screen', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await signIn(page, 'Dueño');
  await shot(page, 'caja-movil');
  await openCustomer(page, 'Lucas', 'Lucas');
  await shot(page, 'ficha-movil');
  await page.setViewportSize(PC);
  await shot(page, 'caja-ficha-pc');
  await shot(page, 'caja-ficha-pc', 'dark');
});

test('activity and settings', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await signIn(page, 'Dueño');
  await page.getByRole('link', { name: 'Actividad' }).click();
  await page.getByRole('heading', { name: 'Actividad reciente' }).waitFor();
  await shot(page, 'actividad-movil');
  await page.getByRole('link', { name: 'Mi local' }).click();
  await page.getByRole('heading', { name: 'Mi local' }).waitFor();
  await shot(page, 'mi-local-movil');
  await page.getByRole('link', { name: /^Puntos/ }).click();
  await page.locator('.actionbar').waitFor();
  await shot(page, 'ajustes-puntos-movil');
});

test('setup wizard', async ({ context, page }) => {
  await page.setViewportSize(PHONE);
  await page.goto('login');
  await page.getByRole('button', { name: /^Administrador, entrar como/ }).click();
  await page.waitForURL(/\/admin/);
  await shot(page, 'plataforma-movil');
  await page.goto('admin/nueva');
  await page.getByLabel('Nombre').fill('Barbería Nueva');
  await page.getByLabel('Email del dueño').fill('owner-new@example.test');
  await page.getByRole('button', { name: 'Crear e invitar al dueño' }).click();
  const link = await page.getByRole('link', { name: 'Abrir en otra pestaña' }).getAttribute('href');
  const owner = await context.newPage();
  await owner.setViewportSize(PHONE);
  await owner.goto('login');
  await owner.getByLabel('Tu email').fill('owner-new@example.test');
  await owner.getByRole('button', { name: 'Entrar', exact: true }).click();
  await owner.waitForURL((url) => !url.pathname.endsWith('/login'));
  await owner.goto(link!);
  await owner.getByLabel('Tu nombre').fill('Nora');
  await owner.getByRole('button', { name: 'Aceptar invitación' }).click();
  await owner.getByText('Paso 1 de 5').waitFor();
  await shot(owner, 'asistente-paso1-movil');
  for (let i = 0; i < 2; i++) await owner.getByRole('button', { name: 'Siguiente' }).click();
  await owner.getByText('Paso 3 de 5').waitFor();
  await shot(owner, 'asistente-paso3-movil');
});
