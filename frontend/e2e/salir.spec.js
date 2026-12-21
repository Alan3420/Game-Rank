import { test, expect } from '@playwright/test';
import { montarApi, sinApertura, conSesion } from './apiFalsa.js';

// Cerrar sesion apaga la galeria y detras aparece el acceso

async function salir(page) {
  await sinApertura(page);
  const sesion = await conSesion(page);
  await montarApi(page, sesion);
  await page.goto('/privacidad');
  await page.locator('.sh-user button').first().click();
  await page.getByRole('button', { name: 'Sign out' }).click();
}

test('la sala se apaga, la sesion se cierra a oscuras y se llega al acceso', async ({ page }) => {
  await salir(page);
  await expect(page.locator('.dp')).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: "You've signed out." })).toBeAttached();
  // mientras se apaga, la pagina de detras no se puede tocar y la sesion sigue
  expect(await page.evaluate(() => [document.getElementById('app').inert, !!localStorage.getItem('token')])).toEqual([true, true]);
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.locator('.dp')).toHaveCount(0);
  expect(await page.evaluate(() => [document.getElementById('app').inert, localStorage.getItem('token'), document.activeElement.id])).toEqual([false, null, 'contenido']);
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  await expect(page.locator('.toast')).toHaveCount(0);
});

test('con movimiento reducido sale en el acto con el aviso de siempre', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await salir(page);
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.locator('.dp')).toHaveCount(0);
  await expect(page.locator('.toast').filter({ hasText: "You've signed out." })).toBeVisible();
});
