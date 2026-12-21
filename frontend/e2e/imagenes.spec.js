import { test, expect } from '@playwright/test';
import { montarApi, sinApertura, conSesion } from './apiFalsa.js';

// Una portada que aun no habia llegado aparece con un fundido; la que ya
// estaba cargada se ve sin mas

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
const juego = (id) => ({ id, name: 'Game ' + id, imge_url: 'https://media.rawg.io/media/games/' + id + '.jpg', release_date: '2020-05-01', rating: 4, metacritic: 80 });

async function catalogo(page, retraso) {
  await sinApertura(page);
  const sesion = await conSesion(page);
  await montarApi(page, {
    ...sesion,
    'GET /content/catalog': ({ query }) => ({ games: Array.from({ length: 20 }, (_, i) => juego(200 + i)), count: 200, page: Number(query.page) }),
    'GET /favorite/check/*': { is_favorite: false },
  });
  // las portadas tardan en llegar la primera vez; despues salen al momento,
  // como de la cache (interceptando, el navegador no la usa). La ruta mas nueva manda
  const vistas = new Set();
  await page.route(/media\.rawg\.io/, async (route) => {
    const url = route.request().url();
    if (!vistas.has(url)) { vistas.add(url); await new Promise((r) => setTimeout(r, retraso)); }
    await route.fulfill({ status: 200, contentType: 'image/png', body: PNG, headers: { 'cache-control': 'max-age=3600' } });
  });
  await page.addInitScript(() => {
    window.__fundidos = [];
    const animar = Element.prototype.animate;
    Element.prototype.animate = function (marcos, opciones) {
      if (this.tagName === 'IMG' && Array.isArray(marcos) && marcos[0] && marcos[0].opacity === 0) window.__fundidos.push(this.currentSrc);
      return animar.call(this, marcos, opciones);
    };
  });
  await page.goto('/content/overview');
  return page.locator('.pz__link img').first();
}

const cargada = (img) => expect.poll(() => img.evaluate((e) => e.complete && e.naturalWidth > 0), { timeout: 5000 }).toBe(true);

test('la que llega de la red aparece con un fundido y queda entera', async ({ page }) => {
  const img = await catalogo(page, 700);
  await cargada(img);
  await expect.poll(() => page.evaluate(() => window.__fundidos.length)).toBeGreaterThan(0);
  await page.waitForTimeout(400);
  expect(await img.evaluate((e) => [getComputedStyle(e).opacity, e.getAnimations().length])).toEqual(['1', 0]);
});

test('al volver a una pagina ya vista las portadas no parpadean', async ({ page }) => {
  const img = await catalogo(page, 200);
  await cargada(img);
  await page.getByRole('link', { name: 'Trends' }).first().click();
  await expect(page).toHaveURL(/tendencias/);
  await page.getByRole('link', { name: 'Catalog' }).first().click();
  const vuelta = page.locator('.pz__link img').first();
  await expect(vuelta).toBeVisible();
  const antes = await page.evaluate(() => window.__fundidos.length);
  await cargada(vuelta);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.__fundidos.length)).toBe(antes);
});

test('con movimiento reducido aparece sin fundido', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const img = await catalogo(page, 300);
  await cargada(img);
  await page.waitForTimeout(300);
  expect(await img.evaluate((e) => getComputedStyle(e).opacity)).toBe('1');
  expect(await page.evaluate(() => window.__fundidos.length)).toBe(0);
});
