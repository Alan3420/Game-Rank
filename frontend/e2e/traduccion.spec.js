import { test, expect } from '@playwright/test';
import { montarApi, sinApertura, conSesion, USUARIO } from './apiFalsa.js';

// Los textos de RAWG (descripcion, logros y biografias) llegan traducidos del
// servidor cuando se pide lang=es, con la atribucion que exige Google, y se
// sustituyen sin recargar la vista al cambiar de idioma

const ATRIBUCION = 'Traducido por Google Translate';

const ficha = (es) => ({
  id: 50, name: 'Game 50', imge_url: null, release_date: '2020-05-01', rating: 4, metacritic: 80,
  description: es ? '<p>Una ciudad enorme te espera.</p>' : '<p>A huge city awaits you.</p>',
  ...(es ? { translated: true } : {}),
  genres: [], movies: [], platforms: [], developers: [], stores: [], team: [], screenshots: [],
});

const logros = (es) => [{
  id: 1, image: null, percent: 40,
  name: es ? 'Primer paso' : 'First step',
  description: es ? 'Termina el prólogo' : 'Finish the prologue',
  ...(es ? { translated: true } : {}),
}];

async function prepararFicha(page) {
  await sinApertura(page);
  return montarApi(page, {
    'GET /content/overview/*': ({ query }) => ficha(query.lang === 'es'),
    'GET /content/overview/*/logros': ({ query }) => logros(query.lang === 'es'),
    'GET /content/overview/*/saga': [],
    'GET /content/overview/*/adicciones': [],
    'GET /content/overview/*/parecidos': [],
    'GET /comment/game/*': { comments: [], total: 0, has_more: false },
    'GET /comment/avg/*': { game_id: 50, avg_rating: 0 },
  });
}

const pidieron = (llamadas, ruta) => llamadas.filter((l) => l.ruta === ruta).map((l) => l.query.lang);
const cambiarA = (page, nombre) => page.getByRole('button', { name: new RegExp(nombre) }).click();

test('en ingles la ficha no pide traduccion ni muestra atribucion', async ({ page }) => {
  const llamadas = await prepararFicha(page);
  await page.goto('/game/50');

  await expect(page.locator('#gd-about-text')).toHaveText('A huge city awaits you.');
  await expect(page.locator('.gx-ach__desc')).toHaveText('Finish the prologue');
  await expect(page.locator('.tg')).toHaveCount(0);
  expect(pidieron(llamadas, '/content/overview/50')).toEqual([undefined]);
  expect(pidieron(llamadas, '/content/overview/50/logros')).toEqual([undefined]);
});

test('al cambiar de idioma la descripcion y los logros se sustituyen sin recargar', async ({ page }) => {
  const llamadas = await prepararFicha(page);
  await page.goto('/game/50');
  await expect(page.locator('.gx-ach__desc')).toHaveText('Finish the prologue');
  await page.evaluate(() => { window.sinRecargar = true; });

  await cambiarA(page, 'Switch language to Español');
  await expect(page.locator('#gd-about-text')).toHaveText('Una ciudad enorme te espera.');
  await expect(page.locator('.gx-ach__name')).toHaveText('Primer paso');
  await expect(page.locator('.gx-ach__desc')).toHaveText('Termina el prólogo');
  await expect(page.locator('#gd-about-text')).toHaveAttribute('lang', 'es-x-mtfrom-en');
  const atribuciones = page.getByRole('link', { name: ATRIBUCION });
  await expect(atribuciones).toHaveCount(2);
  await expect(atribuciones.first()).toHaveAttribute('href', 'http://translate.google.com');

  await cambiarA(page, 'Cambiar el idioma a English');
  await expect(page.locator('#gd-about-text')).toHaveText('A huge city awaits you.');
  await expect(page.locator('.gx-ach__desc')).toHaveText('Finish the prologue');
  await expect(page.locator('.tg')).toHaveCount(0);

  expect(await page.evaluate(() => window.sinRecargar)).toBe(true);
  expect(pidieron(llamadas, '/content/overview/50')).toEqual([undefined, 'es', undefined]);
});

test('si la traduccion tarda, el idioma elegido al final es el que manda', async ({ page }) => {
  await sinApertura(page);
  let soltar;
  const espera = new Promise((listo) => { soltar = listo; });
  await montarApi(page, {
    'GET /content/overview/*': async ({ query }) => {
      if (query.lang === 'es') await espera;
      return ficha(query.lang === 'es');
    },
    'GET /content/overview/*/*': [],
    'GET /comment/game/*': { comments: [], total: 0, has_more: false },
    'GET /comment/avg/*': { game_id: 50, avg_rating: 0 },
  });
  await page.goto('/game/50');
  await expect(page.locator('#gd-about-text')).toHaveText('A huge city awaits you.');

  await cambiarA(page, 'Switch language to Español');
  await cambiarA(page, 'Cambiar el idioma a English');
  soltar();
  await page.waitForTimeout(1800);
  await expect(page.locator('#gd-about-text')).toHaveText('A huge city awaits you.');
  await expect(page.locator('.tg')).toHaveCount(0);
});

test('los oficios de los creditos salen del diccionario, sin pedir traduccion', async ({ page }) => {
  await sinApertura(page);
  const equipo = [
    { id: 1, name: 'Ana', image: null, roles: ['Director', 'Artist'] },
    { id: 2, name: 'Bo', image: null, roles: ['Composer'] },
  ];
  await montarApi(page, {
    'GET /content/overview/*': { ...ficha(false), team: equipo },
    'GET /content/overview/*/*': [],
    'GET /comment/game/*': { comments: [], total: 0, has_more: false },
    'GET /comment/avg/*': { game_id: 50, avg_rating: 0 },
  });
  await page.goto('/game/50');
  const oficios = page.locator('.gx-credits__list .gx-muted');
  await expect(oficios).toHaveText(['Director, Artist', 'Composer']);

  await cambiarA(page, 'Switch language to Español');
  await expect(oficios).toHaveText(['Dirección, arte', 'Música']);
});

test('la biografia de un estudio se pide y se atribuye en el idioma elegido', async ({ page }) => {
  await sinApertura(page);
  const sesion = await conSesion(page, { ...USUARIO, gallery_public: true });
  const autor = (es) => ({
    kind: 'developer', id: 10, name: 'Estudio', image: null, background: null, positions: [],
    about: [es ? 'Un estudio que hace juegos de aventura.' : 'A studio that makes adventure games.'],
    ...(es ? { about_translated: true } : {}),
    games_count: 0, since: null, latest: null, metacritic_average: null, metacritic_count: 0,
    best_rated: null, most_collected: null, works: [], upcoming: [], extras: [],
  });
  await montarApi(page, {
    ...sesion,
    'GET /favorite/listFav': { favorites: [] },
    'GET /content/autor/*/*': ({ query }) => autor(query.lang === 'es'),
  });
  await page.goto('/studio/10');
  const texto = page.locator('#rt-about-text');
  await expect(texto).toHaveText('A studio that makes adventure games.');
  await expect(page.locator('.tg')).toHaveCount(0);

  await page.evaluate(() => localStorage.setItem('gr-idioma', 'es'));
  await page.reload();
  await expect(texto).toHaveText('Un estudio que hace juegos de aventura.');
  await expect(page.getByRole('link', { name: ATRIBUCION })).toBeVisible();
});

test('los terminos publican el aviso que exige Google', async ({ page }) => {
  await sinApertura(page);
  await montarApi(page, {});
  await page.goto('/terminos');
  await expect(page.getByText('GOOGLE DISCLAIMS ALL WARRANTIES', { exact: false })).toBeAttached();
  await expect(page.locator('a[href="https://cloud.google.com/translate"]')).toBeAttached();
});
