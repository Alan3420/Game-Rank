import { test, expect } from '@playwright/test';
import { montarApi, sinApertura, conSesion } from './apiFalsa.js';

// Con mala conexion la ficha solo deja bajar hasta el aviso de carga; cuando
// llegan los datos se desbloquea sin que la obra salte

const juego = (id) => ({
  id, name: 'Game ' + id, imge_url: 'https://media.rawg.io/media/games/' + id + '.jpg', release_date: '2020-05-01', rating: 4, metacritic: 80,
});
const ficha = (id) => ({
  ...juego(id), description: '<p>' + 'Text. '.repeat(200) + '</p>', genres: [{ name: 'Puzzle' }], screenshots: [], movies: [], platforms: [], developers: [], stores: [], team: [],
});

async function preparar(page) {
  let soltar;
  const espera = new Promise((listo) => { soltar = listo; });
  await sinApertura(page);
  const sesion = await conSesion(page);
  await montarApi(page, {
    ...sesion,
    'GET /content/catalog': { games: [juego(203), juego(204)], count: 2, page: 1 },
    'GET /favorite/check/*': { is_favorite: false },
    'GET /content/overview/*': async () => { await espera; return ficha(203); },
    'GET /content/overview/*/*': [],
    'GET /comment/game/*': { comments: [], total: 0, has_more: false },
    'GET /comment/avg/*': { game_id: 203, avg_rating: 0 },
  });
  return () => soltar();
}

const recorrido = (page) => page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
const bajarDelTodo = async (page) => {
  await page.evaluate(() => scrollTo(0, 100000));
  await page.waitForTimeout(200);
};

async function desdeElCatalogo(page) {
  await page.goto('/content/overview');
  await page.getByRole('link', { name: 'Game 203' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Game 203' })).toBeVisible();
}

for (const [como, abrir] of [['desde una tarjeta', desdeElCatalogo], ['con el enlace directo', (page) => page.goto('/game/203')]]) {
  test('cargando ' + como + ' solo se baja hasta el aviso', async ({ page }) => {
    const soltar = await preparar(page);
    await abrir(page);
    const aviso = page.locator('.gx-espera');
    await expect(aviso).toHaveText('Loading game');
    const tope = await recorrido(page);
    expect(tope).toBeGreaterThan(40);
    expect(tope).toBeLessThanOrEqual(120);
    await bajarDelTodo(page);
    await expect(aviso).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.sh-foot')).toBeHidden();

    soltar();
    await expect(aviso).toHaveCount(0);
    await expect(page.locator('.gx-label')).toHaveCount(1);
    expect(await recorrido(page)).toBeGreaterThan(1000);
    await expect(page.locator('.sh-foot')).toBeVisible();
  });
}

test('al llegar los datos la obra vuelve a su sitio sin saltar ni cambiar de tamano', async ({ page }) => {
  const soltar = await preparar(page);
  await desdeElCatalogo(page);
  await bajarDelTodo(page);
  const y = await page.evaluate(() => scrollY);
  // cuadro a cuadro: donde esta la obra fija mientras se desbloquea
  await page.evaluate(() => {
    const pin = document.querySelector('[data-expo="pin"]');
    const obra = document.querySelector('[data-expo="hang"]');
    window.__alturas = [];
    window.__anchos = [];
    const mirar = () => {
      window.__alturas.push(pin.getBoundingClientRect().top);
      window.__anchos.push(obra.getBoundingClientRect().width);
      if (window.__alturas.length < 90) requestAnimationFrame(mirar);
    };
    mirar();
  });
  soltar();
  await expect(page.locator('.gx-espera')).toHaveCount(0);
  await page.waitForTimeout(1600);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  const anchos = await page.evaluate(() => window.__anchos);
  expect(Math.max(...anchos) - Math.min(...anchos)).toBeLessThan(2);
  const alturas = await page.evaluate(() => window.__alturas);
  // se desliza: pasa por sitios intermedios, sea cual sea el ritmo de cuadros
  const enCamino = alturas.filter((a) => a > alturas[0] + 1 && a < alturas.at(-1) - 1);
  expect(enCamino.length).toBeGreaterThan(0);
  expect(Math.round(alturas.at(-1) - alturas[0])).toBe(y);
  // y la animacion del scroll funciona: al bajar la obra se enmarca
  await page.evaluate(() => scrollTo(0, innerHeight * 1.4));
  await expect.poll(() => page.locator('[data-expo="frame"]').evaluate((el) => Number(getComputedStyle(el).opacity))).toBeGreaterThan(0.9);
});
