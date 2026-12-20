import { test, expect } from '@playwright/test';
import { montarApi, sinApertura } from './apiFalsa.js';

// Paginas publicas: legales, 404 y el cambio de tema

test.beforeEach(async ({ page }) => {
  await sinApertura(page);
  await montarApi(page);
});

test('la politica de privacidad es publica y su indice salta a cada seccion', async ({ page }) => {
  await page.goto('/privacidad');
  await expect(page.getByRole('heading', { level: 1, name: 'Privacy Policy' })).toBeVisible();
  await expect(page).toHaveTitle('Game Rank - Privacy policy');

  const indice = page.getByRole('navigation', { name: 'Contents' });
  await indice.getByRole('link', { name: /Your Rights/ }).click();
  await expect(indice.getByRole('link', { name: /Your Rights/ })).toHaveAttribute('aria-current', 'location');
});

test('los terminos enlazan a la politica de privacidad', async ({ page }) => {
  await page.goto('/terminos');
  await expect(page.getByRole('heading', { level: 1, name: 'Terms and Conditions' })).toBeVisible();
  await page.locator('.terminos-hero').getByRole('link', { name: 'Privacy Policy' }).click();
  await expect(page).toHaveURL(/\/privacidad$/);
});

test('una ruta inexistente muestra la pagina 404', async ({ page }) => {
  const respuesta = await page.goto('/no-existe-esta-sala');
  expect(respuesta.ok()).toBe(true);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page).toHaveURL(/no-existe-esta-sala$/);
  await expect(page.getByRole('link', { name: /home|gallery|catalog/i }).first()).toBeVisible();
});

test('el tema cambia y se recuerda al recargar', async ({ page }) => {
  await page.goto('/terminos');
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-theme', 'dark');

  await page.getByRole('button', { name: /Switch to the day gallery/ }).click();
  await expect(html).toHaveAttribute('data-theme', 'light');

  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'light');
  await expect(page.getByRole('button', { name: /Switch to the night gallery/ })).toBeVisible();
});
