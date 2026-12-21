import { test, expect } from '@playwright/test';
import { montarApi, sinApertura, conSesion } from './apiFalsa.js';

// Al filtrar u ordenar, la pared del catalogo se reordena en vez de vaciarse.
// Al colgar el ultimo juego de una saga se enciende su rail

const juego = (id) => ({
  id, name: 'Game ' + id, imge_url: 'https://media.rawg.io/media/games/' + id + '.jpg', release_date: '2020-05-01', rating: 4, metacritic: 80,
});
const lista = (...ids) => ({ games: ids.map(juego), count: ids.length });

const POR_ORDEN = {
  '-metacritic': lista(8, 3, 21, 1, 22),
  name: lista(31, 32),
  '-released': lista(),
};

async function abrir(page, { filtrado } = {}) {
  await sinApertura(page);
  const sesion = await conSesion(page);
  await montarApi(page, {
    ...sesion,
    'GET /content/catalog': lista(1, 2, 3, 4, 5, 6, 7, 8),
    'GET /content/filtered': filtrado || (({ query }) => POR_ORDEN[query.ordering]),
    'GET /favorite/check/*': ({ ruta }) => ({ is_favorite: ruta.endsWith('/3') }),
  });
  await page.goto('/content/overview');
  await expect(page.getByRole('link', { name: 'Game 8' })).toBeVisible();
}

const nombres = (page) => page.locator('.cat-grid > li:not(.pared-leave-active) .pz__name');
const ordenar = async (page, opcion) => {
  await page.getByRole('button', { name: /^Sort/ }).click();
  await page.getByRole('menuitemradio', { name: opcion }).click();
};

async function enSuSitio(page) {
  await expect(page.locator('.pared-move, .pared-enter-active, .pared-leave-active, .is-espera')).toHaveCount(0);
  await page.mouse.move(2, 2);
  const torcidas = await page.locator('.cat-grid > li').evaluateAll((l) => l.filter((x) => getComputedStyle(x).transform !== 'none' || getComputedStyle(x).opacity !== '1').length);
  expect(torcidas).toBe(0);
}

test('lo que sigue en la pared se desliza y lo nuevo se cuelga', async ({ page }) => {
  await abrir(page);
  await enSuSitio(page);
  await expect(page.getByRole('button', { name: 'Remove Game 3 from your gallery' })).toBeVisible();
  await page.locator('.cat-grid > li', { hasText: 'Game 8' }).evaluate((li) => { li.dataset.misma = 'si'; });
  await ordenar(page, /Metacritic/);
  await expect(page.locator('[data-misma]')).toHaveClass(/pared-move/);
  // el corazon de lo que sigue no se apaga mientras se comprueba
  await expect(page.getByRole('button', { name: 'Remove Game 3 from your gallery' })).toHaveCount(1);
  await page.evaluate(() => scrollBy({ top: 80, behavior: 'instant' }));
  await enSuSitio(page);
  await expect(nombres(page)).toHaveText(['Game 8', 'Game 3', 'Game 21', 'Game 1', 'Game 22']);
  await expect(page.locator('.cat-grid > li').first()).toHaveAttribute('data-misma', 'si');
});

test('mientras llega la respuesta la pared no se vacia y solo cuenta la ultima', async ({ page }) => {
  let soltar;
  const espera = new Promise((listo) => { soltar = listo; });
  await abrir(page, {
    filtrado: async ({ query }) => {
      if (query.ordering === '-metacritic') await espera;
      return POR_ORDEN[query.ordering];
    },
  });
  await ordenar(page, /Metacritic/);
  await expect(page.locator('.cat-grid')).toHaveClass(/is-espera/);
  await expect(page.locator('.cat-skel')).toHaveCount(0);
  await expect(nombres(page)).toHaveCount(8);
  await ordenar(page, /^Name/);
  await expect(nombres(page)).toHaveText(['Game 31', 'Game 32']);
  soltar();
  await page.waitForTimeout(400);
  await expect(nombres(page)).toHaveText(['Game 31', 'Game 32']);
  await enSuSitio(page);
});

test('ordenar mientras las obras aun estan entrando tambien las desliza', async ({ page }) => {
  await abrir(page);
  await ordenar(page, /Metacritic/);
  await ordenar(page, /Relevance/);
  await ordenar(page, /Metacritic/);
  await enSuSitio(page);
  await expect(nombres(page)).toHaveText(['Game 8', 'Game 3', 'Game 21', 'Game 1', 'Game 22']);
});

test('sin resultados se vacia y al quitar el orden vuelve', async ({ page }) => {
  await abrir(page);
  await ordenar(page, /Newest/);
  await expect(page.getByText('Nothing on these walls.')).toBeVisible();
  await expect(page.locator('.cat-grid > li')).toHaveCount(0);
  await ordenar(page, /Relevance/);
  await expect(nombres(page)).toHaveCount(8);
  await enSuSitio(page);
});

test('la lista tambien se reordena', async ({ page }) => {
  await abrir(page);
  await page.getByRole('button', { name: 'List' }).click();
  await ordenar(page, /Metacritic/);
  await expect(page.locator('.cat-row__name')).toHaveText(['Game 8', 'Game 3', 'Game 21', 'Game 1', 'Game 22']);
  await expect(page.locator('.fila-move, .fila-enter-active')).toHaveCount(0);
});

test('con movimiento reducido cambia sin mover nada', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page);
  await ordenar(page, /Metacritic/);
  await expect(nombres(page)).toHaveText(['Game 8', 'Game 3', 'Game 21', 'Game 1', 'Game 22']);
  expect(await page.evaluate(() => document.getAnimations().filter((a) => a.effect.target.closest('.cat-grid')).length)).toBe(0);
});

// ── saga ──

async function abrirSaga(page, enGaleria) {
  await sinApertura(page);
  const sesion = await conSesion(page);
  await montarApi(page, {
    ...sesion,
    'GET /content/overview/*': ({ ruta }) => ({
      ...juego(Number(ruta.split('/').pop())), description: '<p>Text.</p>', genres: [], screenshots: [], movies: [], platforms: [], developers: [], stores: [], team: [],
    }),
    'GET /content/overview/*/saga': [juego(51), juego(52), juego(53)],
    'GET /content/overview/*/adicciones': [],
    'GET /content/overview/*/logros': [],
    'GET /content/overview/*/parecidos': [],
    'GET /comment/game/*': { comments: [], total: 0, has_more: false },
    'GET /comment/avg/*': { game_id: 1, avg_rating: 0 },
    'GET /favorite/check/*': { is_favorite: enGaleria.includes(50) },
    'GET /favorite/status/*': { status: null },
    'GET /favorite/listFav': { favorites: enGaleria.filter((id) => id !== 50).map(juego) },
    'POST /favorite/add': { message: 'ok' },
  });
  await page.addInitScript(() => {
    window.__luces = 0;
    new MutationObserver((c) => c.forEach((m) => m.addedNodes.forEach((n) => { if (n.classList?.contains('gs__luces')) window.__luces++; })))
      .observe(document, { childList: true, subtree: true });
  });
  await page.goto('/game/50');
  await expect(page.locator('.gs__entry')).toHaveCount(4);
}

const luces = (page) => page.evaluate(() => window.__luces);
const colgar = (page, id) => page.getByRole('button', { name: `Add Game ${id} to your gallery` }).click();

test('colgar el ultimo de la saga enciende el rail, los anteriores no', async ({ page }) => {
  await abrirSaga(page, [50, 51]);
  await colgar(page, 52);
  await expect(page.locator('.gs__claim')).toHaveText('3 of 4 in your gallery.');
  await page.waitForTimeout(900);
  expect(await luces(page)).toBe(0);
  await colgar(page, 53);
  await expect(page.locator('.gs__claim')).toHaveText('The whole series is in your gallery.');
  await expect(page.locator('.gs__luces')).toHaveCount(1);
  await page.evaluate(() => scrollBy({ top: 40, behavior: 'instant' }));
  await expect(page.locator('.gs')).toHaveClass(/is-completa/);
  await expect(page.locator('.gs__luces, .cuelga-luz')).toHaveCount(0);
  expect(await luces(page)).toBe(1);
});

test('si se completa desde la ficha, la luz espera a que se llegue a la saga', async ({ page }) => {
  await abrirSaga(page, [51, 52, 53]);
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await page.getByRole('button', { name: /Add to your gallery$/ }).first().click();
  await expect(page.locator('.gs__claim')).toHaveText('The whole series is in your gallery.');
  await page.waitForTimeout(900);
  const fuera = await page.locator('.gs').evaluate((g) => g.getBoundingClientRect().top > innerHeight);
  if (fuera) expect(await luces(page)).toBe(0);
  await page.locator('.gs__line').scrollIntoViewIfNeeded();
  await expect.poll(() => luces(page)).toBe(1);
  await expect(page.locator('.gs')).toHaveClass(/is-completa/);
});

test('una saga que ya estaba completa se ve encendida sin celebrarlo', async ({ page }) => {
  await abrirSaga(page, [50, 51, 52, 53]);
  await page.locator('.gs__line').scrollIntoViewIfNeeded();
  await expect(page.locator('.gs')).toHaveClass(/is-completa/);
  await page.waitForTimeout(800);
  expect(await luces(page)).toBe(0);
});
