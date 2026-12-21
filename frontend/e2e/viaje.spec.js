import { test, expect } from '@playwright/test';
import { montarApi, sinApertura, conSesion } from './apiFalsa.js';

// La caratula viaja del catalogo a la ficha y vuelve a su hueco

const juego = (id) => ({
  id, name: 'Game ' + id, imge_url: 'https://media.rawg.io/media/games/' + id + '.jpg', release_date: '2020-05-01', rating: 4, metacritic: 80,
});
const PAGINA = Array.from({ length: 20 }, (_, i) => juego(200 + i));
const ficha = (id) => ({
  ...juego(id), description: '<p>Text.</p>', genres: [{ name: 'Puzzle' }], screenshots: [], movies: [], platforms: [], developers: [], stores: [], team: [],
});

async function preparar(page, { detalle } = {}) {
  await sinApertura(page);
  const sesion = await conSesion(page);
  // cuenta los viajes
  await page.addInitScript(() => {
    window.__viajes = 0;
    const original = document.startViewTransition;
    if (!original) return;
    document.startViewTransition = function (cambio) {
      window.__viajes++;
      return original.call(document, cambio);
    };
  });
  return montarApi(page, {
    ...sesion,
    'GET /content/catalog': ({ query }) => ({ games: PAGINA, count: 200, page: Number(query.page) }),
    'GET /favorite/check/*': { is_favorite: false },
    'GET /content/overview/*': detalle || (({ ruta }) => ficha(Number(ruta.split('/').pop()))),
    'GET /content/overview/*/saga': [],
    'GET /content/overview/*/adicciones': [],
    'GET /content/overview/*/logros': [],
    'GET /content/overview/*/parecidos': [],
    'GET /comment/game/*': { comments: [], total: 0, has_more: false },
    'GET /comment/avg/*': { game_id: 1, avg_rating: 0 },
  });
}

const viajes = (page) => page.evaluate(() => window.__viajes);

async function sinRastro(page) {
  await expect(page.locator('html')).not.toHaveClass(/obra-/);
  await expect(page.locator('[style*="view-transition-name"]')).toHaveCount(0);
}

test('la ficha se cuelga con la portada y el titulo sin esperar al servidor', async ({ page }) => {
  let soltar;
  const espera = new Promise((listo) => { soltar = listo; });
  await preparar(page, { detalle: async () => { await espera; return ficha(203); } });
  await page.goto('/content/overview');
  await page.getByRole('link', { name: 'Game 203' }).click();
  await expect(page).toHaveURL(/\/game\/203$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Game 203' })).toBeVisible();
  await expect(page.locator('.ao__previa')).toHaveAttribute('src', /crop\/600\/400\/games\/203/);
  await expect(page.locator('.gx-expo')).toHaveAttribute('aria-busy', 'true');
  expect(await viajes(page)).toBe(1);
  soltar();
  await expect(page.locator('.gx-title__meta')).toHaveText(/Puzzle/);
  await expect(page.locator('.ao__obra')).toHaveClass(/is-lista/);
  await sinRastro(page);
});

test('al volver, el catalogo sigue en su pagina y su scroll sin pedirlo otra vez', async ({ page }) => {
  const llamadas = await preparar(page);
  await page.goto('/content/overview?page=3');
  const pieza = page.getByRole('link', { name: 'Game 215' });
  await pieza.scrollIntoViewIfNeeded();
  await page.evaluate(() => scrollBy(0, 80));
  // al pulsar, no antes: Playwright puede mover la pagina para hacer clic
  await page.evaluate(() => document.addEventListener('click', () => { window.__alPulsar = scrollY; }, { capture: true, once: true }));
  const pedidas = () => llamadas.filter((l) => l.ruta === '/content/catalog').length;
  const n = pedidas();

  await pieza.click();
  await expect(page.locator('.gx-expo')).toHaveAttribute('aria-busy', 'false');
  await expect(page).toHaveURL(/\/game\/215$/);
  const antes = await page.evaluate(() => window.__alPulsar);
  expect(antes).toBeGreaterThan(100);
  await page.getByRole('button', { name: 'Catalog' }).click();

  await expect(page).toHaveURL(/\/content\/overview\?page=3$/);
  await expect(pieza).toBeInViewport();
  expect(Math.abs(await page.evaluate(() => scrollY) - antes)).toBeLessThan(2);
  expect(pedidas()).toBe(n);
  expect(await viajes(page)).toBe(2);
  await sinRastro(page);
});

test('volver a mitad del vuelo no deja nada a medias', async ({ page }) => {
  await preparar(page);
  await page.goto('/content/overview');
  const pieza = page.getByRole('link', { name: 'Game 201' });
  for (let i = 0; i < 3; i++) {
    await pieza.click();
    await expect(page).toHaveURL(/\/game\/201$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/content\/overview$/);
  }
  await sinRastro(page);
  await pieza.click();
  await expect(page.locator('.gx-title__meta')).toHaveText(/Puzzle/);
  await sinRastro(page);
});

test('con movimiento reducido se cambia de pagina sin viaje', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await preparar(page);
  await page.goto('/content/overview');
  await page.getByRole('link', { name: 'Game 203' }).click();
  await expect(page.locator('.gx-title__meta')).toHaveText(/Puzzle/);
  expect(await viajes(page)).toBe(0);
});
