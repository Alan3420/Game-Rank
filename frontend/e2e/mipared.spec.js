import { test, expect } from '@playwright/test';
import { montarApi, sinApertura, conSesion, USUARIO } from './apiFalsa.js';

// La galeria propia entra una vez por visita: hilo de laton, obras que se
// cuelgan y cifras que cuentan. Las reseñas de mas entran en fila

const juego = (id, status) => ({
  id, name: 'Game ' + id, imge_url: 'https://media.rawg.io/media/games/' + id + '.jpg', release_date: '2020-05-01', status,
});
const resena = (n) => ({ id_comment: n, id_game_api: 1, rating: 4, description: 'Review ' + n, date_of_comment: '2026-0' + (n % 9 + 1) + '-01' });

async function abrir(page, favoritos) {
  await sinApertura(page);
  const sesion = await conSesion(page, { ...USUARIO, gallery_public: true });
  await montarApi(page, {
    ...sesion,
    'GET /favorite/listFav': { favorites: favoritos },
    'GET /comment/user': { comments: Array.from({ length: 7 }, (_, i) => resena(i + 1)), user: USUARIO },
  });
  await page.goto('/profile');
}

const LLENA = [juego(1, 'jugando'), ...Array.from({ length: 8 }, (_, i) => juego(10 + i, 'completado')), juego(2, 'pendiente')];

async function quietas(page) {
  await page.waitForTimeout(1400);
  return page.locator('.pf-wall > li, .pf-review, .pf-wall-text').evaluateAll((l) => l.filter((x) => getComputedStyle(x).opacity !== '1' || getComputedStyle(x).transform !== 'none').length);
}

test('las salas se cuelgan al bajar, las cifras acaban en su valor y nada se queda apagado', async ({ page }) => {
  await abrir(page, LLENA);
  await expect(page.locator('.pf-llega')).toHaveCount(1);
  await expect(page.locator('.pf-wall > li[data-entra]')).toHaveCount(10);
  await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
  await expect(page.locator('[data-entra="espera"]')).toHaveCount(0);
  expect(await quietas(page)).toBe(0);
  await expect(page.locator('.pf-wall-text strong').first()).toHaveText('10');
  await expect(page.locator('#pf-room-completado .pf-room__n')).toHaveText('8');
});

test('al volver de una ficha la galeria ya esta colgada', async ({ page }) => {
  await abrir(page, LLENA);
  await expect(page.locator('.pf-wall > li[data-entra]')).toHaveCount(10);
  await page.locator('#pf-room-jugando .pz__link').click();
  await expect(page).toHaveURL(/\/game\/1$/);
  await page.goBack();
  await expect(page.locator('.pf-wall > li')).toHaveCount(10);
  await expect(page.locator('.pf-llega, [data-entra]')).toHaveCount(0);
});

test('la galeria vacia enciende su luz y deja el clavo a la vista', async ({ page }) => {
  await abrir(page, []);
  await expect(page.getByRole('heading', { name: 'Your walls are bare.' })).toBeVisible();
  await page.waitForTimeout(2000);
  const [luz, clavo] = await page.locator('.pf-empty__frame').evaluate((m) => [
    getComputedStyle(m.querySelector('.pf-empty__light')).opacity, getComputedStyle(m, '::after').opacity,
  ]);
  expect([luz, clavo]).toEqual(['1', '1']);
});

test('las reseñas de mas entran en fila y al plegar desaparecen en el acto', async ({ page }) => {
  await abrir(page, LLENA);
  await expect(page.locator('.pf-review')).toHaveCount(4);
  await page.getByRole('button', { name: 'Show all 7 reviews' }).click();
  await expect(page.locator('.pf-review')).toHaveCount(7);
  await expect(page.locator('.pf-resena-enter-active')).toHaveCount(3);
  await page.getByRole('button', { name: 'Show fewer' }).click();
  await expect(page.locator('.pf-review')).toHaveCount(4);
});

test('con movimiento reducido no se oculta ni se mueve nada', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page, LLENA);
  await expect(page.locator('.pf-wall > li')).toHaveCount(10);
  await expect(page.locator('.pf-llega, [data-entra]')).toHaveCount(0);
  expect(await page.locator('.pf-wall > li').evaluateAll((l) => l.filter((x) => x.getAnimations().length).length)).toBe(0);
});
