import { test, expect } from '@playwright/test';
import { montarApi, sinApertura, conSesion, con } from './apiFalsa.js';

// Añadir un juego lo cuelga: el marco se dibuja y no queda nada despues

const juego = (id) => ({
  id, name: 'Game ' + id, imge_url: 'https://media.rawg.io/media/games/' + id + '.jpg', release_date: '2020-05-01', rating: 4, metacritic: 80,
});
const PAGINA = Array.from({ length: 20 }, (_, i) => juego(200 + i));

async function preparar(page, alta) {
  await sinApertura(page);
  const sesion = await conSesion(page);
  return montarApi(page, {
    ...sesion,
    'GET /content/catalog': { games: PAGINA, count: 200, page: 1 },
    'GET /favorite/check/*': { is_favorite: false },
    'GET /favorite/list': { games: [] },
    'POST /favorite/add': alta || { message: 'ok' },
    'DELETE /favorite/remove': { message: 'ok' },
    'PUT /favorite/status': { message: 'ok' },
    'GET /content/overview/*': { ...juego(203), description: '', genres: [], screenshots: [], movies: [], platforms: [], developers: [], stores: [], team: [] },
    'GET /content/overview/*/*': [],
    'GET /comment/game/*': { comments: [], total: 0, has_more: false },
    'GET /comment/avg/*': { game_id: 203, avg_rating: 0 },
  });
}

const pieza = (page, n) => page.locator('.pz', { hasText: 'Game ' + n });
const trazo = (page, n) => pieza(page, n).locator('.cuelga-linea')
  .evaluate((el) => Number(getComputedStyle(el).getPropertyValue('--cuelga')));

test('el marco espera al servidor, se cierra al confirmar y luego se retira', async ({ page }) => {
  let soltar;
  const espera = new Promise((listo) => { soltar = listo; });
  const llamadas = await preparar(page, async () => { await espera; return { message: 'ok' }; });
  await page.goto('/content/overview');
  const corazon = pieza(page, 203).getByRole('button', { name: /your gallery/ });
  await corazon.click();
  // pulsar otra vez mientras tanto no lo pide dos veces
  await corazon.click();
  await page.waitForTimeout(1100);
  expect(await trazo(page, 203)).toBeCloseTo(0.3, 1);
  await expect(corazon).toHaveAttribute('aria-pressed', 'false');
  soltar();
  await expect(corazon).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => trazo(page, 203)).toBeGreaterThan(1);
  await expect(page.locator('.cuelga-marco, .cuelga-luz')).toHaveCount(0);
  await expect(pieza(page, 203).locator('.pz__hang')).toHaveCSS('rotate', 'none');
  expect(llamadas.filter((l) => l.ruta === '/favorite/add')).toHaveLength(1);
});

test('si falla, la linea vuelve al clavo y el juego sigue fuera', async ({ page }) => {
  await preparar(page, con(500, {}));
  await page.goto('/content/overview');
  const corazon = pieza(page, 203).getByRole('button', { name: /your gallery/ });
  await corazon.click();
  await expect(page.locator('.toast-title')).toHaveText('Gallery not updated');
  await expect(corazon).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.cuelga-marco')).toHaveCount(0);
});

test('añadir y quitar seguido, con scroll, no deja restos', async ({ page }) => {
  await preparar(page);
  await page.goto('/content/overview');
  const corazon = pieza(page, 203).getByRole('button', { name: /your gallery/ });
  for (const estado of ['true', 'false', 'true', 'false']) {
    await corazon.click();
    await expect(corazon).toHaveAttribute('aria-pressed', estado);
    await page.evaluate(() => scrollBy(0, 60));
  }
  // el marco va con su obra, no con la pantalla
  const d = await pieza(page, 203).evaluate((el) => {
    const m = el.querySelector('.cuelga-marco');
    return m ? Math.abs(m.getBoundingClientRect().left - el.querySelector('.pz__art').getBoundingClientRect().left) : 6;
  });
  expect(d).toBeLessThan(12);
  await expect(page.locator('.cuelga-marco')).toHaveCount(0);
});

test('en la ficha el marco recorre el boton y la barra cabe entera', async ({ page }) => {
  await preparar(page);
  await page.goto('/game/203');
  await page.getByRole('button', { name: 'Add to your gallery' }).click();
  const boton = page.getByRole('button', { name: 'In your gallery' });
  await expect(boton).toBeVisible();
  await expect(boton.locator('.cuelga-marco--boton')).toHaveCount(1);
  await expect(page.locator('.cuelga-marco')).toHaveCount(0);
  await expect(page.locator('.gx-bar').getByRole('link', { name: 'Compare' })).toBeInViewport({ ratio: 1 });
});

test('con movimiento reducido solo cambia el corazon', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await preparar(page);
  await page.goto('/content/overview');
  const corazon = pieza(page, 203).getByRole('button', { name: /your gallery/ });
  await corazon.click();
  await expect(corazon).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.cuelga-marco')).toHaveCount(0);
});
