import { test, expect } from '@playwright/test';
import { montarApi, sinApertura, conSesion } from './apiFalsa.js';

// Sin resultados en el catalogo: el marco vacio del 404, mas pequeno, entra
// cuando se han ido las obras y su lampara duda antes de quedarse encendida

const juego = (id) => ({
  id, name: 'Game ' + id, imge_url: 'https://media.rawg.io/media/games/' + id + '.jpg', release_date: '2020-05-01', rating: 4, metacritic: 80,
});
const lista = (...ids) => ({ games: ids.map(juego), count: ids.length });

async function vaciar(page) {
  await sinApertura(page);
  const sesion = await conSesion(page);
  await montarApi(page, {
    ...sesion,
    'GET /content/catalog': lista(1, 2, 3, 4, 5, 6),
    'GET /content/filtered': lista(),
    'GET /favorite/check/*': { is_favorite: false },
  });
  await page.goto('/content/overview');
  await expect(page.getByRole('link', { name: 'Game 6' })).toBeVisible();
  await page.getByRole('button', { name: /^Sort/ }).click();
  await page.getByRole('menuitemradio', { name: /Newest/ }).click();
  return page.locator('.cat-empty');
}

const enMarcha = (page) => page.evaluate(() =>
  document.querySelector('.cat-empty').getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length);

test('el marco vacio entra tras las obras y su lampara acaba encendida y quieta', async ({ page }) => {
  const vacio = await vaciar(page);
  await expect(vacio).toBeVisible();
  await expect(vacio.locator('.mv')).toHaveAttribute('aria-hidden', 'true');
  // mientras salen las obras aun no se ve
  expect(Number(await vacio.evaluate((e) => getComputedStyle(e).opacity))).toBeLessThan(0.5);
  await expect.poll(() => enMarcha(page)).toBeGreaterThan(0);
  // se puede desplazar mientras se enciende
  await page.evaluate(() => scrollBy({ top: 120, behavior: 'instant' }));
  await expect.poll(() => enMarcha(page), { timeout: 6000 }).toBe(0);
  expect(await vacio.evaluate((e) => [
    getComputedStyle(e).opacity,
    getComputedStyle(e.querySelector('.mv'), '::after').opacity,
    getComputedStyle(e.querySelector('.mv__lampara')).rotate,
  ])).toEqual(['1', '0', '0deg']);
  await expect(page.getByRole('button', { name: 'Clear filters' })).toHaveCount(0);
});

test('en el movil el marco queda encima del texto', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'solo movil');
  const vacio = await vaciar(page);
  await expect(vacio.locator('.cat-empty__title')).toBeVisible();
  const [marco, titulo] = await Promise.all([vacio.locator('.mv').boundingBox(), vacio.locator('.cat-empty__title').boundingBox()]);
  expect(marco.y + marco.height).toBeLessThanOrEqual(titulo.y);
  expect(marco.width).toBeCloseTo(150, 0);
});

test('con movimiento reducido aparece de golpe y encendido', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const vacio = await vaciar(page);
  await expect(vacio).toBeVisible();
  expect(await enMarcha(page)).toBe(0);
  expect(await vacio.evaluate((e) => [getComputedStyle(e).opacity, getComputedStyle(e.querySelector('.mv'), '::after').opacity])).toEqual(['1', '0']);
});
