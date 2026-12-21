import { test, expect } from '@playwright/test';
import { montarApi, sinApertura, conSesion, con, USUARIO } from './apiFalsa.js';

// La galeria publica (/u/<nickname>) y la ficha de un juego sin cuenta

const juego = (id, name, status) => ({
  id, name, status, imge_url: 'https://media.rawg.io/media/games/' + id + '.jpg', release_date: '2020-05-01', rating: 4.5, metacritic: 90,
});

const resena = (id, g, rating, description) => ({
  id_comment: id, id_game_api: g.id, game: g, rating, description, date_of_comment: '2026-11-0' + id, date_of_update: null,
});

const ALPHA = juego(101, 'Alpha Quest', 'completado');
const BETA = juego(102, 'Beta Racer', 'jugando');
const GALERIA = {
  nickname: 'grace', since: 2025, public: true, is_owner: false,
  games: [ALPHA, BETA, juego(103, 'Gamma Tactics', null)],
  reviews: [resena(2, BETA, 2, 'Runs out of road.'), resena(1, ALPHA, 5, 'The one I keep going back to.')],
};

const FICHA = {
  id: 101, name: 'Alpha Quest', release_date: '2020-05-01', description: '<p>A long walk.</p>', imge_url: ALPHA.imge_url,
  rating: 4.5, metacritic: 90, genres: [], screenshots: [], movies: [], platforms: [], developers: [], stores: [], team: [],
};

// lo que el backend manda sin token: apodo, sin nombre ni id
const RESENA_ANONIMA = {
  id_comment: 1, id_user: null, username: null, nickname: 'grace', has_gallery: true, id_game_api: 101,
  description: 'The one I keep going back to.', rating: 5, date_of_comment: '2026-11-01', date_of_update: null,
};

const RUTAS_FICHA = {
  'GET /content/overview/*': FICHA,
  'GET /content/overview/*/saga': [{ ...juego(104, 'Alpha Quest II'), tba: false }],
  'GET /content/overview/*/adicciones': [],
  'GET /content/overview/*/logros': [],
  'GET /content/overview/*/parecidos': [],
  'GET /comment/game/*': { comments: [RESENA_ANONIMA], total: 1, has_more: false },
  'GET /comment/avg/*': { game_id: 101, avg_rating: 5 },
};

test.beforeEach(async ({ page }) => {
  await sinApertura(page);
});

test('una galeria se ve sin cuenta: salas, lo mejor puntuado y reseñas', async ({ page }) => {
  await montarApi(page, { 'GET /player/grace': GALERIA });
  await page.goto('/u/grace');

  await expect(page.getByRole('heading', { level: 1, name: '@grace' })).toBeVisible();
  await expect(page).toHaveTitle('Game Rank - @grace');
  await expect(page.getByText('3 games hang here: 1 playing, 1 completed.')).toBeVisible();

  const mejor = page.getByRole('region', { name: 'Rated highest' });
  await expect(mejor.getByRole('link', { name: 'Alpha Quest' })).toHaveAttribute('href', '/game/101');
  await expect(mejor.getByText('The one I keep going back to.')).toBeVisible();
  // la reseña de 2 estrellas no se destaca, va con las demas
  await expect(mejor.getByText('Runs out of road.')).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'More reviews' }).getByText('Runs out of road.')).toBeVisible();

  for (const sala of ['Playing', 'Completed', 'Also on the wall']) await expect(page.getByRole('region', { name: sala })).toBeVisible();
  // nada que editar en la galeria de otro
  await expect(page.getByRole('button', { name: /Change status|Remove/ })).toHaveCount(0);
  await expect(page.locator('.ju-invite').getByRole('link', { name: 'Open your gallery' })).toBeVisible();
});

test('una galeria oculta o inexistente lo dice sin distinguir cual', async ({ page }) => {
  await montarApi(page);
  await page.goto('/u/nadie');
  await expect(page.getByRole('heading', { level: 1, name: "This gallery isn't on view." })).toBeVisible();
  await expect(page).toHaveURL(/\/u\/nadie$/);
});

test('la ficha se ve sin cuenta y las reseñas van firmadas con el apodo', async ({ page }) => {
  const llamadas = await montarApi(page, { ...RUTAS_FICHA, 'GET /player/grace': GALERIA });
  await page.goto('/game/101');
  await expect(page.getByRole('heading', { level: 1, name: 'Alpha Quest' })).toBeVisible();

  const resenas = page.locator('#gd-reviews');
  await expect(resenas.locator('.gx-review__name')).toHaveText('@grace');
  await expect(resenas.locator('textarea')).toHaveCount(0);
  await expect(resenas.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login?redirect=/game/101');

  // nada de la galeria propia: ni estados ni botones de añadir
  await expect(page.getByText('2 games so far.')).toBeVisible();
  await expect(page.getByText('Not in your gallery')).toHaveCount(0);
  expect(llamadas.filter((l) => l.ruta.startsWith('/favorite'))).toEqual([]);

  await resenas.getByRole('link', { name: 'Gallery of @grace' }).click();
  await expect(page).toHaveURL(/\/u\/grace$/);
  await expect(page.getByRole('heading', { level: 1, name: '@grace' })).toBeVisible();
});

test('el resto sigue pidiendo cuenta', async ({ page }) => {
  await montarApi(page);
  for (const ruta of ['/content/overview', '/compare?a=101', '/studio/9', '/profile']) {
    await page.goto(ruta);
    await expect(page).toHaveURL(/\/login\?redirect=/);
  }
});

test('el dueño oculta su galeria desde los ajustes', async ({ page }) => {
  const sesion = await conSesion(page, { ...USUARIO, gallery_public: true });
  const llamadas = await montarApi(page, {
    ...sesion,
    'GET /favorite/listFav': { favorites: [ALPHA] },
    'GET /comment/user': { comments: [], user: USUARIO },
    'PUT /settings/gallery': ({ cuerpo }) => ({ user: { ...USUARIO, gallery_public: cuerpo.public } }),
  });
  await page.goto('/profile');
  await expect(page.getByRole('link', { name: 'Public page' })).toHaveAttribute('href', '/u/ada');

  await page.getByRole('button', { name: 'Account settings' }).click();
  const interruptor = page.getByRole('switch', { name: 'Public gallery' });
  await expect(interruptor).toBeChecked();
  await interruptor.click();
  await expect(interruptor).not.toBeChecked();
  await expect(page.getByText('Only you can see your gallery.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Public page' })).toHaveCount(0);
  expect(llamadas.find((l) => l.ruta === '/settings/gallery').cuerpo).toEqual({ public: false });
});

test('si no se puede guardar, el interruptor vuelve a su sitio', async ({ page }) => {
  const sesion = await conSesion(page, { ...USUARIO, gallery_public: true });
  await montarApi(page, {
    ...sesion,
    'GET /favorite/listFav': { favorites: [] },
    'GET /comment/user': { comments: [], user: USUARIO },
    'PUT /settings/gallery': con(500, { message: 'Error' }),
  });
  await page.goto('/profile');
  await page.getByRole('button', { name: 'Account settings' }).click();
  await page.getByRole('switch', { name: 'Public gallery' }).click();
  await expect(page.getByText("Your gallery's visibility wasn't changed.").first()).toBeAttached();
  await expect(page.getByRole('switch', { name: 'Public gallery' })).toBeChecked();
});

test('las salas se encienden al llegar a ellas, y una sola vez', async ({ page }) => {
  await montarApi(page, { ...RUTAS_FICHA, 'GET /player/grace': GALERIA });
  await page.goto('/u/grace');
  const obra = page.locator('.ju-work');
  await expect(obra).toHaveAttribute('data-entra', 'si');
  // saltar al final no deja nada apagado por el camino
  await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
  await expect(page.locator('[data-entra="espera"]')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.querySelector('.ju').getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length)).toBe(0);
  for (const p of await page.locator('.ju-wall > li, .ju-work img, .ju-review').all()) await expect(p).toHaveCSS('opacity', '1');

  await page.locator('.ju-wall').getByRole('link', { name: 'Beta Racer' }).click();
  await expect(page).toHaveURL(/\/game\/102$/);
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1, name: '@grace' })).toBeVisible();
  await expect(page.locator('[data-entra]')).toHaveCount(0);
});

test('con movimiento reducido la galeria sale entera', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await montarApi(page, { 'GET /player/grace': GALERIA });
  await page.goto('/u/grace');
  await expect(page.locator('.ju-work')).toBeVisible();
  await expect(page.locator('[data-entra]')).toHaveCount(0);
});
