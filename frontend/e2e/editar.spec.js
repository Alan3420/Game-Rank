import { test, expect } from '@playwright/test';
import { montarApi, sinApertura, conSesion, USUARIO } from './apiFalsa.js';

// Editar una reseña lleva al formulario: se baja hasta el si no se ve, el foco
// pasa al texto, una linea de laton lo marca y la reseña editada se aparta

const otras = Array.from({ length: 8 }, (_, i) => ({
  id_comment: 10 + i, id_user: 90 + i, username: 'Player ' + i, nickname: 'p' + i, rating: 3, date_of_comment: '2026-01-01',
  description: 'A long and careful review of the game that takes a few lines to read through. '.repeat(2),
}));
const mia = { id_comment: 2, id_user: USUARIO.id_user, username: 'Ada', nickname: 'ada', description: 'Loved it.', rating: 4, date_of_comment: '2026-01-02' };

async function ficha(page) {
  await sinApertura(page);
  const sesion = await conSesion(page);
  const reseñas = [...otras, mia];
  await montarApi(page, {
    ...sesion,
    'GET /favorite/check/*': { is_favorite: false },
    'GET /content/overview/*': { id: 203, name: 'Game 203', imge_url: 'https://media.rawg.io/media/games/203.jpg', release_date: '2020-05-01', description: '', genres: [], screenshots: [], movies: [], platforms: [], developers: [], stores: [], team: [] },
    'GET /content/overview/*/*': [],
    'GET /comment/game/*': () => ({ comments: reseñas, total: reseñas.length, has_more: false }),
    'GET /comment/avg/*': { game_id: 203, avg_rating: 0 },
  });
  await page.goto('/game/203');
  const propia = page.locator('.gx-review', { hasText: 'Loved it.' });
  await propia.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  return { propia, form: page.locator('.gx-form'), texto: page.getByLabel('Your review') };
}

const aLaVista = (loc) => loc.evaluate((e) => {
  const c = e.getBoundingClientRect();
  return c.top >= 0 && c.top < innerHeight;
});

test('editar lleva al formulario, lo marca y aparta la reseña', async ({ page }) => {
  const { propia, form, texto } = await ficha(page);
  await propia.getByRole('button', { name: 'Edit review' }).click();
  await expect(texto).toBeFocused();
  await expect(texto).toHaveValue('Loved it.');
  await expect(form).toHaveClass(/is-llamada/);
  await expect(propia).toHaveClass(/is-editando/);
  await expect.poll(() => aLaVista(form)).toBe(true);
  await expect(page.getByRole('heading', { name: 'Edit your review' })).toBeVisible();
  // la linea se apaga sola
  await expect(form).not.toHaveClass(/is-llamada/, { timeout: 3000 });
  expect(await form.evaluate((e) => getComputedStyle(e, '::after').opacity)).toBe('0');

  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(propia).not.toHaveClass(/is-editando/);
});

test('en escritorio el formulario ya se ve y la pagina no se mueve', async ({ page, isMobile }) => {
  test.skip(isMobile, 'en el movil el formulario va encima de la lista');
  const { propia, form, texto } = await ficha(page);
  await expect.poll(() => aLaVista(form)).toBe(true);
  const y = await page.evaluate(() => scrollY);
  await propia.getByRole('button', { name: 'Edit review' }).click();
  await expect(texto).toBeFocused();
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => scrollY)).toBe(y);
});

test('en el movil se baja hasta el formulario', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'solo movil');
  const { propia, form } = await ficha(page);
  expect(await aLaVista(form)).toBe(false);
  const y = await page.evaluate(() => scrollY);
  await propia.getByRole('button', { name: 'Edit review' }).tap();
  await expect.poll(() => aLaVista(form)).toBe(true);
  expect(await page.evaluate(() => scrollY)).toBeLessThan(y);
  // al terminar el desplazamiento suave el formulario queda bajo la cabecera,
  // no tapado por ella (a mitad de camino aun asoma por arriba)
  const cabecera = await page.locator('.sh-top').boundingBox();
  await expect.poll(async () => (await form.boundingBox()).y).toBeGreaterThanOrEqual(cabecera.y + cabecera.height);
});

test('con movimiento reducido salta sin linea de laton', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const { propia, form, texto } = await ficha(page);
  await propia.getByRole('button', { name: 'Edit review' }).click();
  await expect(texto).toBeFocused();
  expect(await aLaVista(form)).toBe(true);
  await expect(form).not.toHaveClass(/is-llamada/);
});
