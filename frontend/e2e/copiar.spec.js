import { test, expect } from '@playwright/test';
import { montarApi, sinApertura } from './apiFalsa.js';

// Copiar el enlace: el texto se cruza con un fundido, el check se dibuja y el
// boton no cambia de ancho

// en el movil comparte con el menu del sistema; esto es el copiado de escritorio
test.skip(({ isMobile }) => isMobile, 'en el movil se usa el menu de compartir');

const GALERIA = { nickname: 'grace', since: 2025, public: true, is_owner: false, games: [], reviews: [] };

async function abrir(page) {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await sinApertura(page);
  await montarApi(page, { 'GET /player/grace': GALERIA });
  await page.goto('/u/grace');
  const boton = page.getByRole('button', { name: 'Share gallery' });
  await expect(boton).toBeVisible();
  return boton;
}

test('copiar cambia el texto sin mover el ancho y dibuja el check', async ({ page }) => {
  const boton = await abrir(page);
  const ancho = await boton.evaluate((e) => e.getBoundingClientRect().width);
  await boton.click();
  await expect(page.getByRole('button', { name: 'Link copied' })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/\/u\/grace$/);
  await page.waitForTimeout(500);
  const estado = await page.locator('.ec').evaluate((e) => ({
    ancho: e.closest('button').getBoundingClientRect().width,
    antes: getComputedStyle(e.querySelector('.ec__antes')).opacity,
    despues: getComputedStyle(e.querySelector('.ec__despues')).opacity,
    trazo: getComputedStyle(e.querySelector('.ec__check path')).strokeDashoffset,
    anuncio: e.querySelector('[aria-live]').textContent,
  }));
  expect(estado).toEqual({ ancho, antes: '0', despues: '1', trazo: '0px', anuncio: 'Link copied' });
  // a los dos segundos vuelve
  await expect(page.getByRole('button', { name: 'Share gallery' })).toBeVisible({ timeout: 3000 });
});

test('con movimiento reducido el cambio es inmediato', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const boton = await abrir(page);
  await boton.click();
  await page.waitForTimeout(30);
  expect(await page.locator('.ec__despues').evaluate((e) => getComputedStyle(e).opacity)).toBe('1');
});
