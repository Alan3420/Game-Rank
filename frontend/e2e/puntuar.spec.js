import { test, expect } from '@playwright/test';
import { montarApi, sinApertura, conSesion, USUARIO } from './apiFalsa.js';

// Las estrellas al puntuar, la reseña recien publicada y la entrada de Trends

const juego = (id, valor) => ({
  id, name: 'Game ' + id, imge_url: 'https://media.rawg.io/media/games/' + id + '.jpg', release_date: '2020-05-01', stat_value: valor,
});
const ajena = { id_comment: 1, id_user: 99, username: 'Bob', nickname: 'bob', description: 'Fine.', rating: 3, date_of_comment: '2026-01-01' };

async function ficha(page) {
  await sinApertura(page);
  const sesion = await conSesion(page);
  const reseñas = [ajena];
  await montarApi(page, {
    ...sesion,
    'GET /favorite/check/*': { is_favorite: false },
    'GET /content/overview/*': { ...juego(203), description: '', genres: [], screenshots: [], movies: [], platforms: [], developers: [], stores: [], team: [] },
    'GET /content/overview/*/*': [],
    'GET /comment/game/*': () => ({ comments: reseñas, total: reseñas.length, has_more: false }),
    'GET /comment/avg/*': { game_id: 203, avg_rating: 0 },
    'POST /comment/create': ({ cuerpo }) => {
      reseñas.unshift({ id_comment: 2, id_user: USUARIO.id_user, username: 'Ada', nickname: 'ada', description: cuerpo.description, rating: cuerpo.rating, date_of_comment: '2026-01-02' });
      return { message: 'ok' };
    },
  });
  await page.goto('/game/203');
}

test('puntuar enciende las estrellas y publicar coloca la reseña arriba', async ({ page }) => {
  await ficha(page);
  const formulario = page.locator('.gx-form');
  const estrella = (n) => page.getByRole('button', { name: `Rate ${n} of 5` });
  await estrella(5).scrollIntoViewIfNeeded();
  const alto = (await formulario.boundingBox()).height;

  await estrella(5).click();
  await expect(page.locator('.gx-rate__star.is-on')).toHaveCount(5);
  await expect(page.locator('.destello')).toHaveCount(1);
  await expect(page.locator('.destello')).toHaveCount(0);
  // puntuar no mueve el formulario
  expect((await formulario.boundingBox()).height).toBeCloseTo(alto, 0);

  await estrella(4).click();
  await expect(estrella(4)).toHaveAttribute('aria-pressed', 'true');
  await expect(estrella(5)).toHaveAttribute('aria-pressed', 'false');

  await page.getByLabel('Your review').fill('Loved it.');
  await page.getByRole('button', { name: 'Publish review' }).click();
  const primera = page.locator('.gx-review').first();
  await expect(primera).toContainText('Loved it.');
  await expect(primera).toHaveClass(/is-nueva/);
  await expect(primera).not.toHaveClass(/is-nueva/);
  await expect(page.locator('.gx-rate__star.is-on')).toHaveCount(4);
});

const TENDENCIAS = {
  mas_coleccion: [juego(1, 12), juego(2, 8), juego(3, 8), juego(4, 5), juego(5, 2)],
  mejor_valorados: [juego(6, 4.8), juego(7, 4.1)],
  mas_comentados: [juego(8, 9), juego(9, 3)],
  mas_favoritos: [juego(10, 7), juego(11, 1)],
};

async function trends(page) {
  await sinApertura(page);
  const sesion = await conSesion(page);
  await montarApi(page, { ...sesion, 'GET /tendencias': TENDENCIAS, 'GET /favorite/list': { statuses: [] } });
}

test('en Trends cada puesto entra al asomar y las cifras acaban en su valor', async ({ page }) => {
  await trends(page);
  await page.goto('/tendencias');
  const sala = page.locator('#tr-collected');
  await expect(sala.locator('.tr-first')).toHaveAttribute('data-entra', 'si');
  await expect(sala.locator('.tr-first .tr-cifra')).toHaveText('12');

  const ultima = page.locator('#tr-favorited .tr-list > li').last();
  await expect(ultima).toHaveAttribute('data-entra', 'espera');
  // bajar de golpe hasta el final no deja nada escondido
  await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
  await expect(page.locator('[data-entra="espera"]')).toHaveCount(0);
  await expect(ultima.locator('.tr-cifra')).toHaveText('1');
  await expect(ultima.locator('.tr-row')).toHaveCSS('opacity', '1');
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await expect(sala.locator('.tr-list .tr-row').first()).toHaveCSS('opacity', '1');
  await expect(page.locator('#tr-rated .tr-first .tr-cifra')).toHaveText(/^\d\.\d$/);
});

test('con movimiento reducido Trends sale entera desde el principio', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await trends(page);
  await page.goto('/tendencias');
  await expect(page.locator('#tr-collected .tr-first .tr-cifra')).toHaveText('12');
  await expect(page.locator('[data-entra]')).toHaveCount(0);
});
