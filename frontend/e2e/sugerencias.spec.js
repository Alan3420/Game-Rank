import { test, expect } from '@playwright/test';
import { montarApi, sinApertura, conSesion, con } from './apiFalsa.js';

// Sugerencias al escribir en el buscador de la cabecera (y en el del
// comparador): aparecen tras una pausa, se eligen con flechas o con el raton,
// Intro sin elegir ninguna sigue buscando en el catalogo, y la pagina no se
// mueve ni un pixel mientras se escribe

const NOMBRES = [
  'The Legend of Zelda: Breath of the Wild',
  'The Legend of Zelda: Tears of the Kingdom',
  'Zelda II: The Adventure of Link',
  'The Legend of Zelda: Ocarina of Time',
  "The Legend of Zelda: Majora's Mask",
  'Hyrule Warriors',
  'The Legend of Zelda: A Link to the Past',
  'Zelda: Wind Waker',
];

function catalogo(llamadas) {
  return async ({ query }) => {
    llamadas.push(query.search);
    const q = (query.search || '').toLowerCase();
    if (q === 'super') {
      const muchos = Array.from({ length: 30 }, (_, i) => ({ id: 300 + i, name: 'Super Game ' + (i + 1), imge_url: 'https://media.rawg.io/media/games/s' + i + '.jpg', release_date: '2001-01-01' }));
      return { games: muchos.slice(0, Number(query.per_page) || 20), count: 30 };
    }
    const games = NOMBRES.map((name, i) => ({ id: 100 + i, name, imge_url: 'https://media.rawg.io/media/games/' + i + '.jpg', release_date: 1986 + i * 4 + '-01-01' }))
      .filter((g) => g.name.toLowerCase().includes(q));
    return { games, count: games.length };
  };
}

async function entrar(page, ruta = '/privacidad') {
  const busquedas = [];
  await sinApertura(page);
  const sesion = await conSesion(page);
  await montarApi(page, { ...sesion, 'GET /content/filtered': catalogo(busquedas) });
  await page.goto(ruta);
  // la pagina cargada del todo: si no, el router la devuelve arriba despues
  await expect(page.locator('main h1').first()).toBeVisible();
  await page.waitForTimeout(300);
  return busquedas;
}

// se pulsa por coordenadas, como un usuario: click() y tap() de Playwright
// hacen antes un scroll "hasta ver" que, con la cabecera sticky, mueve la pagina
async function pulsar(page, locator, tactil) {
  const c = await locator.boundingBox();
  const x = c.x + Math.min(60, c.width / 2);
  const y = c.y + c.height / 2;
  if (tactil) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

async function abrirCabecera(page, isMobile) {
  if (isMobile) await pulsar(page, page.locator('.sh-search-toggle'), true);
  else await pulsar(page, page.getByRole('combobox', { name: 'Search games' }), false);
  const campo = page.getByRole('combobox', { name: 'Search games' });
  await expect(campo).toBeFocused();
  return campo;
}

test('a media pagina, escribir no mueve la pagina y las sugerencias aparecen', async ({ page, isMobile }) => {
  await entrar(page);
  await page.evaluate(() => scrollTo(0, 900));
  await page.waitForTimeout(150);
  const y = await page.evaluate(() => scrollY);
  expect(y).toBeGreaterThan(300);
  const campo = await abrirCabecera(page, isMobile);
  // abrir el buscador tampoco mueve la pagina
  expect(await page.evaluate(() => scrollY)).toBe(y);

  const posiciones = [];
  for (const letra of 'zelda') {
    await page.keyboard.type(letra);
    await page.waitForTimeout(60);
    posiciones.push(await page.evaluate(() => scrollY));
  }
  expect(posiciones).toEqual(posiciones.map(() => y));

  const lista = page.getByRole('listbox', { name: 'Suggested games' });
  await expect(lista.getByRole('option')).toHaveCount(8); // siete juegos y "ver todos"
  await expect(campo).toHaveAttribute('aria-expanded', 'true');
  await expect(lista.getByRole('option').last()).toHaveText('See all results for “zelda”');
  // lo escrito va resaltado dentro del nombre
  await expect(lista.locator('.sug__hit').first()).toHaveText('Zelda');
  expect(await page.evaluate(() => scrollY)).toBe(y);
});

test('las flechas eligen una sugerencia e Intro abre su ficha', async ({ page, isMobile }) => {
  await entrar(page);
  const campo = await abrirCabecera(page, isMobile);
  await campo.pressSequentially('zelda');
  await expect(page.getByRole('option')).toHaveCount(8);

  await campo.press('ArrowDown');
  await campo.press('ArrowDown');
  await expect(campo).toHaveAttribute('aria-activedescendant', 'sh-sugerencias-1');
  await expect(page.getByRole('option').nth(1)).toHaveAttribute('aria-selected', 'true');
  await campo.press('Enter');
  await expect(page).toHaveURL(/\/game\/101$/);
});

test('Intro sin elegir sigue buscando en el catalogo, y "ver todos" tambien', async ({ page, isMobile }) => {
  await entrar(page);
  let campo = await abrirCabecera(page, isMobile);
  await campo.pressSequentially('zelda');
  await expect(page.getByRole('option')).toHaveCount(8);
  await campo.press('Enter');
  await expect(page).toHaveURL(/\/content\/overview\?.*q=zelda/);
  await expect(page.getByRole('listbox', { name: 'Suggested games' })).toHaveCount(0);

  await page.goto('/privacidad');
  campo = await abrirCabecera(page, isMobile);
  await campo.pressSequentially('link');
  await page.getByRole('option', { name: 'See all results for “link”' }).click();
  await expect(page).toHaveURL(/\/content\/overview\?.*q=link/);
});

test('con el raton se elige una sugerencia, y sin coincidencias se dice', async ({ page, isMobile }) => {
  await entrar(page);
  const campo = await abrirCabecera(page, isMobile);
  await campo.pressSequentially('hyrule');
  await page.getByRole('option', { name: /Hyrule Warriors/ }).click();
  await expect(page).toHaveURL(/\/game\/105$/);

  await page.goto('/privacidad');
  const otra = await abrirCabecera(page, isMobile);
  await otra.pressSequentially('qwxz');
  await expect(page.getByText('No games match “qwxz”.')).toBeVisible();
  await expect(page.getByRole('option')).toHaveCount(0);
});

test('borrar letras reutiliza lo ya buscado y Escape cierra solo la lista', async ({ page, isMobile }) => {
  const busquedas = await entrar(page);
  const campo = await abrirCabecera(page, isMobile);
  await campo.pressSequentially('zeld');
  await expect(page.getByRole('option')).toHaveCount(8);
  await campo.press('Backspace');
  await campo.press('Backspace');
  await campo.pressSequentially('ld');
  await expect(page.getByRole('option')).toHaveCount(8);
  expect(busquedas.filter((b) => b === 'zeld')).toHaveLength(1);

  await campo.press('Escape');
  await expect(page.getByRole('listbox', { name: 'Suggested games' })).toHaveCount(0);
  await expect(campo).toBeFocused();
});

test('el buscador del comparador sugiere igual y no mueve la pagina', async ({ page }) => {
  await entrar(page, '/compare');
  const campo = page.getByRole('combobox').filter({ hasNot: page.locator('.sh-search__input') }).and(page.locator('.bj__input')).first();
  await campo.click();
  const y = await page.evaluate(() => scrollY);
  await campo.pressSequentially('zelda', { delay: 40 });
  await expect(page.getByRole('option')).toHaveCount(7);
  await expect(page.locator('.bj .sug__hit').first()).toHaveText('Zelda');
  expect(await page.evaluate(() => scrollY)).toBe(y);
  // en el comparador la primera ya esta elegida
  await expect(page.getByRole('option').first()).toHaveAttribute('aria-selected', 'true');
});

test('hasta veinte sugerencias, con scroll dentro del panel y "ver todos" siempre a la vista', async ({ page, isMobile }) => {
  await entrar(page);
  await page.evaluate(() => scrollTo(0, 600));
  const y = await page.evaluate(() => scrollY);
  const campo = await abrirCabecera(page, isMobile);
  expect(await page.evaluate(() => scrollY)).toBe(y);
  await page.keyboard.type('super', { delay: 30 });
  const opciones = page.getByRole('option');
  await expect(opciones).toHaveCount(21);
  await page.waitForTimeout(500);
  const panel = page.locator('.sh-search .sug');
  expect(await panel.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
  await expect(page.getByRole('option', { name: 'See all results for “super”' })).toBeInViewport();

  // las flechas llegan a la ultima sugerencia y la dejan a la vista
  await campo.press('ArrowUp'); // desde arriba: "ver todos"
  await campo.press('ArrowUp'); // la vigesima
  await expect(opciones.nth(19)).toHaveAttribute('aria-selected', 'true');
  await expect(opciones.nth(19)).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => scrollY)).toBe(y);

  // la rueda dentro del panel lo desplaza a el, no a la pagina (en escritorio)
  if (isMobile) return;
  // por coordenadas: hover() de Playwright hace scroll "hasta ver" y con la
  // cabecera sticky mueve la pagina, cosa que un raton de verdad no hace
  const caja = await panel.boundingBox();
  await page.mouse.move(caja.x + caja.width / 2, caja.y + 100);
  await page.mouse.wheel(0, 400);
  await page.waitForTimeout(200);
  expect(await panel.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  expect(await page.evaluate(() => scrollY)).toBe(y);
});

test('el juego conocido sale por delante de los de aficionados que RAWG pone primero', async ({ page, isMobile }) => {
  await sinApertura(page);
  const sesion = await conSesion(page);
  const juego = (id, name, added) => ({ id, name, added, imge_url: null, release_date: '2015-05-18' });
  await montarApi(page, { ...sesion, 'GET /content/filtered': { count: 4, games: [
    juego(1, 'witcher', 3), juego(2, 'Witcher Switcher', 2), juego(3, 'Watchers', 500), juego(4, 'The Witcher 3: Wild Hunt', 20000),
  ] } });
  await page.goto('/privacidad');
  await expect(page.locator('main h1').first()).toBeVisible();
  const campo = await abrirCabecera(page, isMobile);
  await campo.pressSequentially('witcher');
  await expect(page.getByRole('option')).toHaveCount(5);
  await expect(page.getByRole('option').first()).toContainText('The Witcher 3: Wild Hunt');
});

test('si la busqueda falla se avisa, y al seguir escribiendo se recupera', async ({ page, isMobile }) => {
  await sinApertura(page);
  const sesion = await conSesion(page);
  const bien = catalogo([]);
  await montarApi(page, { ...sesion, 'GET /content/filtered': (p) => (p.query.search === 'zel' ? con(500, { message: 'x' }) : bien(p)) });
  await page.goto('/privacidad');
  await expect(page.locator('main h1').first()).toBeVisible();
  const campo = await abrirCabecera(page, isMobile);
  await campo.pressSequentially('zel');
  const aviso = page.locator('.sug__fallo');
  await expect(aviso).toBeVisible();
  await expect(aviso).toHaveText('Search failed. Try again.');
  await expect(page.getByRole('option')).toHaveCount(0);
  // Intro sin sugerencias sigue yendo al catalogo, como siempre
  await campo.pressSequentially('d');
  await expect(page.getByRole('option')).toHaveCount(8);
  await expect(aviso).toHaveCount(0);
});

test('el comparador tambien avisa cuando la busqueda falla', async ({ page }) => {
  await sinApertura(page);
  const sesion = await conSesion(page);
  await montarApi(page, { ...sesion, 'GET /content/filtered': con(500, { message: 'x' }) });
  await page.goto('/compare');
  const campo = page.locator('.bj__input').first();
  await campo.click();
  await campo.pressSequentially('zelda');
  const aviso = page.locator('.bj .sug__fallo');
  await expect(aviso).toBeVisible();
  await expect(aviso).toHaveText('Search failed. Try again.');
  await expect(campo).toHaveAttribute('aria-expanded', 'true');
  await campo.press('Escape');
  await expect(aviso).toHaveCount(0);
});
