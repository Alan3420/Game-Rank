import { test, expect } from '@playwright/test';
import { montarApi, sinApertura, conSesion } from './apiFalsa.js';

// Con el dedo, la obra cede un poco bajo el toque y vuelve al soltarla

test.skip(({ isMobile }) => !isMobile, 'solo al tacto');

const juego = (id) => ({ id, name: 'Game ' + id, imge_url: 'https://media.rawg.io/media/games/' + id + '.jpg', release_date: '2020-05-01', rating: 4, metacritic: 80 });

async function catalogo(page) {
  await sinApertura(page);
  const sesion = await conSesion(page);
  await montarApi(page, {
    ...sesion,
    'GET /content/catalog': ({ query }) => ({ games: Array.from({ length: 20 }, (_, i) => juego(200 + i)), count: 200, page: Number(query.page) }),
    'GET /favorite/check/*': { is_favorite: false },
  });
  await page.goto('/content/overview');
  const obra = page.locator('.pz__link').nth(2);
  await expect(obra).toBeVisible();
  await page.waitForTimeout(1200);
  const caja = await obra.boundingBox();
  const cdp = await page.context().newCDPSession(page);
  const x = caja.x + caja.width / 2, y = caja.y + caja.height / 2;
  const toque = (type, dy = 0) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: y + dy }] });
  const escala = () => obra.evaluate((e) => getComputedStyle(e).scale);
  return { toque, escala };
}

test('cede al 98,5 % mientras el dedo esta quieto y vuelve al soltar', async ({ page }) => {
  const { toque, escala } = await catalogo(page);
  await toque('touchStart');
  await page.waitForTimeout(350);
  expect(parseFloat(await escala())).toBeCloseTo(0.985, 3);
  // se suelta fuera de la obra para no abrir la ficha
  await toque('touchMove', 400);
  await page.waitForTimeout(400);
  expect(await escala()).toBe('none');
  await toque('touchEnd');
});

test('si el dedo arranca un scroll, la obra no se mueve', async ({ page }) => {
  const { toque, escala } = await catalogo(page);
  await toque('touchStart');
  for (let i = 1; i <= 6; i++) { await toque('touchMove', -12 * i); await page.waitForTimeout(8); }
  await page.waitForTimeout(200);
  expect(await escala()).toBe('none');
  await toque('touchEnd');
});

test('con movimiento reducido no cede', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const { toque, escala } = await catalogo(page);
  await toque('touchStart');
  await page.waitForTimeout(350);
  expect(await escala()).toBe('none');
  await toque('touchEnd');
});
