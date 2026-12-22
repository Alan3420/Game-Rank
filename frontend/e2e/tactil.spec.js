import { test, expect } from '@playwright/test';
import { montarApi, sinApertura, conSesion } from './apiFalsa.js';

// Con el dedo: ningun campo por debajo de 16px (el iPhone haria zoom al
// tocarlo) y los controles pequenos responden en una zona de unos 40px

test.skip(({ isMobile }) => !isMobile, 'solo en pantallas tactiles');

const juego = (id) => ({ id, name: 'Game ' + id, imge_url: 'https://media.rawg.io/media/games/' + id + '.jpg', release_date: '2020-05-01', rating: 4, metacritic: 80 });

async function entrar(page, ruta) {
  await sinApertura(page);
  const sesion = await conSesion(page);
  await montarApi(page, {
    ...sesion,
    'GET /content/catalog': { games: [1, 2, 3, 4].map(juego), count: 400 },
    'GET /content/overview/*': { ...juego(203), description: 'x '.repeat(900), genres: [], screenshots: [], movies: [], platforms: [], developers: [], stores: [], website: 'https://example.org', team: [{ id: 1, name: 'Ada', roles: ['writer'] }, { id: 2, name: 'Grace', roles: ['director'] }] },
    'GET /content/overview/*/*': [],
    'GET /favorite/check/*': { is_favorite: false },
    'GET /comment/game/*': { comments: [], total: 0, has_more: false },
    'GET /comment/avg/*': { game_id: 203, avg_rating: 0 },
  });
  await page.goto(ruta);
  await expect(page.locator('h1').first()).toBeVisible();
  await page.waitForTimeout(800); // entradas y repintados terminados
}

// hasta donde responde de verdad (incluye zonas invisibles), en alto y ancho
async function zona(locator) {
  await locator.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  return locator.evaluate((el) => {
    const c = el.getBoundingClientRect();
    const x = c.left + c.width / 2;
    const y = c.top + c.height / 2;
    const suyo = (px, py) => el.contains(document.elementFromPoint(px, py));
    let arriba = 0; let abajo = 0; let izq = 0; let der = 0;
    while (arriba < 40 && suyo(x, y - arriba - 1)) arriba++;
    while (abajo < 40 && suyo(x, y + abajo + 1)) abajo++;
    while (izq < 40 && suyo(x - izq - 1, y)) izq++;
    while (der < 40 && suyo(x + der + 1, y)) der++;
    return { alto: arriba + abajo + 1, ancho: izq + der + 1 };
  });
}

for (const ruta of ['/compare', '/guess', '/game/203']) {
  test('ningun campo de ' + ruta + ' provoca zoom', async ({ page }) => {
    await entrar(page, ruta);
    await page.waitForTimeout(600);
    const chicos = await page.locator('input:not([type=checkbox]):not([type=radio]), textarea, select')
      .evaluateAll((l) => l.filter((e) => parseFloat(getComputedStyle(e).fontSize) < 16).map((e) => e.className));
    expect(chicos).toEqual([]);
  });
}

test('corazon, cambio de vista, paginas y marca se aciertan con el dedo', async ({ page }) => {
  await entrar(page, '/content/overview');
  for (const sel of ['.pz__btn', '.cat-switch__btn', '.sh-top .sh-mark']) {
    const z = await zona(page.locator(sel).first());
    expect(z.alto, sel + ' alto').toBeGreaterThanOrEqual(40);
    expect(z.ancho, sel + ' ancho').toBeGreaterThanOrEqual(39);
  }
  expect((await zona(page.locator('.page-btn').nth(1))).alto).toBeGreaterThanOrEqual(40);
  expect((await zona(page.locator('.sh-foot__link').first())).alto).toBeGreaterThanOrEqual(38);
});

test('en la ficha, los creditos y "leer mas" tambien', async ({ page }) => {
  await entrar(page, '/game/203');
  for (const sel of ['.gx-maker.gx-credits__name', '.gx-text-btn']) {
    expect((await zona(page.locator(sel).first())).alto, sel).toBeGreaterThanOrEqual(40);
  }
});

test('el teclado ofrece "buscar" en los buscadores', async ({ page }) => {
  await entrar(page, '/compare');
  await expect(page.locator('.bj__input').first()).toHaveAttribute('enterkeyhint', 'search');
  await expect(page.locator('.sh-search__input')).toHaveAttribute('enterkeyhint', 'search');
});
