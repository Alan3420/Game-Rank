import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { montarApi, sinApertura, conSesion, con, USUARIO } from './apiFalsa.js';

// Detalles de movil: "atras" cierra lo abierto, al volver se conserva el sitio,
// no se gastan datos de mas, nada se queda resaltado y el teclado ayuda

const juego = (id) => ({
  id, id_game: id, name: 'Game ' + id, imge_url: 'https://media.rawg.io/media/games/' + id + '.jpg', release_date: '2020-05-01', rating: 4, metacritic: 80, status: 'jugando', total: 30 - id,
});
const ficha = { ...juego(3), description: '<p>Text.</p>', genres: [], screenshots: [], movies: [], platforms: [], developers: [], stores: [], team: [] };

async function preparar(page, rutas = {}) {
  await sinApertura(page);
  const sesion = await conSesion(page, { ...USUARIO, gallery_public: true });
  return montarApi(page, {
    ...sesion,
    'GET /content/catalog': { games: [1, 2, 3, 4].map(juego), count: 4 },
    'GET /favorite/check/*': { is_favorite: false },
    'GET /favorite/listFav': { favorites: [1, 2].map(juego) },
    'GET /comment/user': { comments: [], user: USUARIO },
    'GET /content/overview/*': ficha,
    'GET /content/overview/*/*': [],
    'GET /comment/game/*': { comments: [], total: 0, has_more: false },
    'GET /comment/avg/*': { game_id: 3, avg_rating: 0 },
    ...rutas,
  });
}

// se llega desde otra pagina de la web, como al navegar de verdad
async function llegar(page, ruta) {
  await page.goto('/privacidad');
  await expect(page.locator('main h1').first()).toBeVisible();
  await page.evaluate((r) => {
    history.pushState({ ...history.state, current: r, position: history.state.position + 1, back: '/privacidad' }, '', r);
    dispatchEvent(new PopStateEvent('popstate', { state: history.state }));
  }, ruta);
  await expect(page).toHaveURL((u) => u.pathname === ruta);
}

test('atras cierra el filtro abierto y el siguiente atras ya sale', async ({ page }) => {
  await preparar(page);
  await llegar(page, '/content/overview');
  const filtro = page.getByRole('button', { name: 'Genre' });
  await filtro.click();
  await expect(filtro).toHaveAttribute('aria-expanded', 'true');
  await page.goBack();
  await expect(filtro).toHaveAttribute('aria-expanded', 'false');
  await expect(page).toHaveURL(/\/content\/overview/);
  await page.goBack();
  await expect(page).toHaveURL(/\/privacidad$/);
});

test('cerrado a mano, atras no se lo vuelve a comer', async ({ page }) => {
  await preparar(page);
  await llegar(page, '/content/overview');
  const filtro = page.getByRole('button', { name: 'Genre' });
  await filtro.click();
  await page.keyboard.press('Escape');
  await expect(filtro).toHaveAttribute('aria-expanded', 'false');
  await page.goBack();
  await expect(page).toHaveURL(/\/privacidad$/);
});

test('atras retrocede dentro del panel de cuenta y despues lo cierra', async ({ page }) => {
  await preparar(page);
  await llegar(page, '/profile');
  await page.getByRole('button', { name: 'Account settings' }).click();
  const panel = page.locator('#pf-panel');
  await page.locator('#pf-pwd-btn').click();
  await expect(page.locator('#pwd-actual')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#pf-pwd-btn')).toBeVisible();
  await page.goBack();
  await expect(panel).toHaveCount(0);
  await expect(page).toHaveURL(/\/profile$/);
});

test('en el movil, atras cierra el buscador y el menu de usuario', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'el buscador plegado solo existe en el movil');
  await preparar(page);
  await llegar(page, '/content/overview');
  const lupa = page.locator('.sh-search-toggle');
  await lupa.click();
  await expect(lupa).toHaveAttribute('aria-expanded', 'true');
  await page.goBack();
  await expect(lupa).toHaveAttribute('aria-expanded', 'false');
  await page.locator('.sh-user__btn').click();
  await expect(page.locator('.sh-menu')).toBeVisible();
  await page.goBack();
  await expect(page.locator('.sh-menu')).toHaveCount(0);
  await expect(page).toHaveURL(/\/content\/overview/);
});

test('al volver de una ficha, tendencias sigue en el mismo sitio aunque los datos tarden', async ({ page }) => {
  const lista = Array.from({ length: 12 }, (_, i) => juego(i + 1));
  await preparar(page, {
    'GET /tendencias': async () => {
      await new Promise((ok) => setTimeout(ok, 900));
      return { mas_coleccion: lista, mejor_valorados: lista, mas_comentados: lista, mas_favoritos: lista };
    },
    'GET /favorite/list': { statuses: [] },
  });
  await page.goto('/tendencias');
  await expect(page.locator('main a[href="/game/8"]').first()).toBeVisible();
  await page.waitForTimeout(600);
  // al fondo: mas abajo de lo que mide la pagina mientras espera los datos
  await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
  await page.waitForTimeout(300);
  const y = await page.evaluate(() => Math.round(scrollY));
  expect(y).toBeGreaterThan(900);
  await page.evaluate(() => [...document.querySelectorAll('main a[href^="/game/"]')].at(-1).click());
  await expect(page).toHaveURL(/\/game\//);
  await expect(page.locator('.gx-label')).toHaveCount(1);
  await page.goBack();
  await expect(page).toHaveURL(/\/tendencias/);
  await expect.poll(() => page.evaluate(() => Math.round(scrollY)), { timeout: 5000 }).toBe(y);
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => Math.round(scrollY))).toBe(y);
});

test('con ahorro de datos los trailers esperan a que se les pulse', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'connection', { value: { saveData: true, effectiveType: '4g' }, configurable: true });
  });
  let n = 0;
  await preparar(page, {
    'GET /content/hero-video': () => ({ ...juego(700 + n), video_url: 'https://video.akamaihd.net/' + n++ + '/movie_max.mp4' }),
  });
  await page.goto('/');
  await expect(page.locator('.hm-play .pi-play')).toHaveCount(1);
  const videos = await page.locator('.hm-sala video').evaluateAll((l) => l.map((v) => ({ preload: v.preload, parado: v.paused })));
  expect(videos.length).toBeGreaterThan(0);
  expect(videos).toEqual(videos.map(() => ({ preload: 'none', parado: true })));
});

test('ningun estilo de raton se aplica al tocar', () => {
  // la tira de años se consulta tocando: ahi el resaltado es lo que se busca
  const exentas = ['.rt-strip__bars:has('];
  const archivos = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? archivos(join(dir, e.name)) : [join(dir, e.name)]));
  const sueltas = [];
  for (const archivo of archivos('src').filter((f) => /\.(css|vue)$/.test(f))) {
    let css = readFileSync(archivo, 'utf8');
    if (archivo.endsWith('.vue')) css = [...css.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
    const pila = [];
    let texto = '';
    for (const c of css.replace(/\/\*[\s\S]*?\*\//g, '')) {
      if (c === '{') {
        const selector = texto.trim();
        const conRaton = pila.some((s) => s.startsWith('@media') && s.includes('hover'));
        if (!selector.startsWith('@') && selector.replace(/:not\(:hover[^)]*\)/g, '').includes(':hover') && !conRaton && !exentas.some((e) => selector.startsWith(e))) sueltas.push(archivo + ': ' + selector);
        pila.push(selector);
        texto = '';
      } else if (c === '}') { pila.pop(); texto = ''; } else if (c === ';') texto = ''; else texto += c;
    }
  }
  expect(sueltas).toEqual([]);
});

test('intro pasa al siguiente campo vacio y envia cuando ya no quedan', async ({ page }) => {
  await sinApertura(page);
  const llamadas = await montarApi(page, { 'POST /user/login': con(401, { message: 'x' }) });
  await page.goto('/login');
  const correo = page.locator('#email');
  const clave = page.locator('#passwd');
  await expect(correo).toHaveAttribute('enterkeyhint', 'next');
  await expect(clave).toHaveAttribute('enterkeyhint', 'go');
  await correo.fill('ada@gmail.com');
  await correo.press('Enter');
  await expect(clave).toBeFocused();
  const intentos = () => llamadas.filter((l) => l.ruta === '/user/login').length;
  expect(intentos()).toBe(0);
  await clave.fill('Secreta1!');
  await clave.press('Enter');
  await expect.poll(intentos).toBe(1);
});

test('el comparador dice que no hay coincidencias', async ({ page }) => {
  await preparar(page, { 'GET /content/filtered': { games: [], count: 0 } });
  await page.goto('/compare');
  const campo = page.locator('.bj__input').first();
  await campo.click();
  await campo.pressSequentially('qwxz');
  await expect(page.locator('.bj .sug__vacio')).toHaveText('No games found.');
});

test('una pulsacion larga no selecciona el texto de los botones', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'solo en pantallas tactiles');
  await preparar(page);
  await page.goto('/content/overview');
  for (const sel of ['.pz__btn', '.cat-switch__btn', '.sh-nav__link']) {
    expect(await page.locator(sel).first().evaluate((el) => getComputedStyle(el).userSelect), sel).toBe('none');
  }
  // el contenido si se puede copiar
  expect(await page.locator('.pz').first().evaluate((el) => getComputedStyle(el).userSelect)).not.toBe('none');
});

for (const [width, height] of [[667, 375], [844, 390]]) {
  test(`con el movil tumbado (${width}x${height}) la barra fija no tapa el titulo`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await preparar(page);
    await page.goto('/game/3');
    await expect(page.locator('.gx-bar')).toBeVisible();
    const titulo = await page.locator('.gx-title__meta').boundingBox();
    const barra = await page.locator('.gx-bar').boundingBox();
    expect(titulo.y + titulo.height).toBeLessThanOrEqual(barra.y);
  });
}

test('las estanterias de la ficha piden las imagenes recortadas', async ({ page }) => {
  await preparar(page, { 'GET /content/overview/*/*': [juego(7), juego(8)] });
  await page.goto('/game/3');
  const arte = page.locator('.gx-shelf__art img').first();
  await arte.scrollIntoViewIfNeeded();
  await expect(arte).toHaveAttribute('src', /\/media\/crop\/600\/400\//);
});

const VISTA_CATALOGO = '**/Content/contenido.vue*';
const irAlCatalogo = (page) => page.locator('.sh-nav__link[href="/content/overview"]').click();

test('si la vista no se descarga lo dice, y reintentar la abre', async ({ page }) => {
  await preparar(page);
  await page.goto('/privacidad');
  await expect(page.locator('main h1').first()).toBeVisible();
  await page.route(VISTA_CATALOGO, (r) => r.abort());
  await irAlCatalogo(page);
  const aviso = page.locator('.toast-error');
  await expect(aviso).toContainText('Page not opened');
  await expect(page).toHaveURL(/\/privacidad$/);

  await page.unroute(VISTA_CATALOGO);
  await aviso.getByRole('button', { name: 'Try again' }).click();
  await expect(page).toHaveURL(/\/content\/overview$/);
  await expect(page.getByRole('link', { name: 'Game 1' })).toBeVisible();
  await expect(aviso).toHaveCount(0);
});

test('con una version nueva publicada recarga en el destino, una sola vez', async ({ page }) => {
  await preparar(page);
  await page.goto('/privacidad');
  await expect(page.locator('main h1').first()).toBeVisible();
  let cargas = 0;
  page.on('load', () => { cargas++; });
  await page.route(VISTA_CATALOGO, (r) => r.abort());
  // la portada publicada ya nombra otro script
  await page.route((url) => url.pathname === '/', (r) => (r.request().resourceType() === 'fetch' ? r.fulfill({ contentType: 'text/html', body: '<html></html>' }) : r.fallback()));
  await irAlCatalogo(page);
  // tras recargar sigue fallando: avisa en vez de volver a recargar
  await expect(page.locator('.toast-error')).toBeVisible();
  await expect(page).toHaveURL(/\/content\/overview$/);
  await page.waitForTimeout(1500);
  expect(cargas).toBe(1);
});

test('en el telefono la apertura no espera a que arranquen los videos', async ({ page, isMobile }) => {
  test.skip(!isMobile);
  const sesion = await conSesion(page, USUARIO);
  await montarApi(page, {
    ...sesion,
    'GET /content/hero-video': { ...juego(9), video_url: 'https://video.akamaihd.net/9/movie_max.mp4' },
    'GET /favorite/listFav': { favorites: [] },
  });
  // el video no llega nunca
  await page.route('https://video.akamaihd.net/**', () => {});
  await page.goto('/');
  await expect(page.locator('#apertura')).toHaveCount(0, { timeout: 8500 });
});
