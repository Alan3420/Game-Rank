import { test, expect } from '@playwright/test';
import { montarApi, sinApertura, conSesion, con, USUARIO } from './apiFalsa.js';

// Cuando la carga falla se dice y se puede reintentar: nunca se ensena como
// una galeria o un catalogo vacios. Y el inicio avisa mientras espera

const juego = (id) => ({
  id, name: 'Game ' + id, imge_url: 'https://media.rawg.io/media/games/' + id + '.jpg', release_date: '2020-05-01', rating: 4, metacritic: 80, status: 'jugando',
});
const roto = con(500, { message: 'x' });

async function preparar(page, rutas) {
  await sinApertura(page);
  const sesion = await conSesion(page, { ...USUARIO, gallery_public: true });
  await montarApi(page, { ...sesion, 'GET /favorite/check/*': { is_favorite: false }, ...rutas });
}

// falla las primeras veces y despues responde
const fallaUnaVez = (respuesta, veces = 1) => {
  let n = 0;
  return () => (n++ < veces ? roto : respuesta);
};

test('el catalogo que no carga lo dice y se reintenta', async ({ page }) => {
  await preparar(page, { 'GET /content/catalog': fallaUnaVez({ games: [juego(1), juego(2)], count: 2 }) });
  await page.goto('/content/overview');
  await expect(page.getByText("The catalog didn't load.")).toBeVisible();
  await expect(page.getByText('Nothing on these walls.')).toHaveCount(0);
  await expect(page.locator('.cat-sub')).toHaveText('');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('link', { name: 'Game 1' })).toBeVisible();
  await expect(page.getByText("The catalog didn't load.")).toHaveCount(0);
});

test('la galeria que no carga no se da por vacia', async ({ page }) => {
  await preparar(page, {
    'GET /favorite/listFav': fallaUnaVez({ favorites: [juego(1), juego(2)] }),
    'GET /comment/user': { comments: [], user: USUARIO },
  });
  await page.goto('/profile');
  await expect(page.getByRole('heading', { name: "Your gallery didn't load." })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Your walls are bare.' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.locator('.pf-wall > li')).toHaveCount(2);
  await expect(page.locator('.pf-fallo')).toHaveCount(0);
});

test('la ficha que no carga tiene boton para reintentar', async ({ page }) => {
  await preparar(page, {
    'GET /content/overview/*': fallaUnaVez({ ...juego(203), description: '<p>Text.</p>', genres: [], screenshots: [], movies: [], platforms: [], developers: [], stores: [], team: [] }),
    'GET /content/overview/*/*': [],
    'GET /comment/game/*': { comments: [], total: 0, has_more: false },
    'GET /comment/avg/*': { game_id: 203, avg_rating: 0 },
  });
  await page.goto('/game/203');
  await expect(page.getByRole('heading', { name: "This game didn't load." })).toBeVisible();
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Game 203' })).toBeVisible();
  await expect(page.locator('.gx-label')).toHaveCount(1);
});

test('el inicio avisa mientras espera y nombra el primer trailer sin esperar a los demas', async ({ page }) => {
  const soltar = [];
  let pedidas = 0;
  await preparar(page, {
    'GET /content/hero-video': async () => {
      const n = pedidas++;
      await new Promise((ok) => { soltar[n] = ok; });
      return { ...juego(700 + n), video_url: 'https://video.akamaihd.net/' + n + '/movie_max.mp4' };
    },
    'GET /favorite/listFav': { favorites: [] },
  });
  await page.goto('/');
  const aviso = page.locator('.hm-espera');
  await expect(aviso).toHaveText('Loading the screens…');
  await expect(aviso).toBeInViewport();
  await expect.poll(() => soltar.length).toBeGreaterThan(0);
  soltar[0]();
  await expect(page.getByRole('heading', { level: 1, name: 'Game 700' })).toBeVisible();
  await expect(aviso).toHaveCount(0);
});
