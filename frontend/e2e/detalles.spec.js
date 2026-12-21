import { test, expect } from '@playwright/test';
import { montarApi, sinApertura, conSesion } from './apiFalsa.js';

// El fundido entre paginas, el reflejo de los logros raros y la lampara del 404

const logro = (id, percent) => ({ id, name: 'Feat ' + id, description: '', image: null, percent });

async function preparar(page) {
  await sinApertura(page);
  const sesion = await conSesion(page);
  await montarApi(page, {
    ...sesion,
    'GET /content/catalog': { games: [], count: 0 },
    'GET /content/overview/*': {
      id: 50, name: 'Game 50', imge_url: null, release_date: '2020-05-01', rating: 4, metacritic: 80, description: '<p>Text.</p>',
      genres: [], movies: [], platforms: [], developers: [], stores: [], team: [], screenshots: [],
    },
    'GET /content/overview/*/saga': [],
    'GET /content/overview/*/adicciones': [],
    'GET /content/overview/*/logros': [logro(1, 2.5), logro(2, 60)],
    'GET /content/overview/*/parecidos': [],
    'GET /comment/game/*': { comments: [], total: 0, has_more: false },
    'GET /comment/avg/*': { game_id: 1, avg_rating: 0 },
    'GET /favorite/check/*': { is_favorite: false },
  });
  // apunta los fundidos del contenido
  await page.addInitScript(() => {
    window.__fundidos = 0;
    const original = Element.prototype.animate;
    Element.prototype.animate = function (...a) {
      if (this.id === 'contenido') window.__fundidos++;
      return original.apply(this, a);
    };
  });
}

const fundidos = (page) => page.evaluate(() => window.__fundidos);

test('cambiar de pagina funde y cambiar la vista de la misma no', async ({ page }) => {
  await preparar(page);
  await page.goto('/terminos');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(await fundidos(page)).toBe(0);
  await page.getByRole('link', { name: 'Catalog' }).first().click();
  await expect(page).toHaveURL(/\/content\/overview/);
  await expect.poll(() => fundidos(page)).toBe(1);
  await page.getByRole('button', { name: 'List' }).click();
  await expect(page).toHaveURL(/view=checklist/);
  expect(await fundidos(page)).toBe(1);
  await expect(page.locator('#contenido')).toHaveCSS('opacity', '1');
});

test('solo los logros raros brillan, y al llegar a ellos', async ({ page }) => {
  await preparar(page);
  await page.goto('/game/50');
  const raro = page.locator('.gx-ach__item', { hasText: 'Feat 1' });
  const comun = page.locator('.gx-ach__item', { hasText: 'Feat 2' });
  await expect(raro).toHaveAttribute('data-entra', /espera|si/);
  await raro.scrollIntoViewIfNeeded();
  await page.evaluate(() => scrollBy({ top: 200, behavior: 'instant' }));
  await expect(raro).toHaveAttribute('data-entra', 'si');
  await expect(comun).not.toHaveAttribute('data-entra', /./);
});

test('la lampara del 404 acaba encendida y quieta', async ({ page }) => {
  await preparar(page);
  await page.goto('/nothing/here');
  await expect(page.getByRole('heading', { name: 'Nothing hangs here.' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.querySelector('.nf').getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length)).toBe(0);
  expect(await page.evaluate(() => [getComputedStyle(document.querySelector('.nf-frame'), '::after').opacity, getComputedStyle(document.querySelector('.mv__lampara')).rotate])).toEqual(['0', '0deg']);
});

test('con movimiento reducido no hay nada de eso', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await preparar(page);
  await page.goto('/nothing/here');
  await expect(page.getByRole('heading', { name: 'Nothing hangs here.' })).toBeVisible();
  expect(await page.evaluate(() => document.querySelector('.nf').getAnimations({ subtree: true }).length)).toBe(0);
  await page.getByRole('link', { name: 'Catalog' }).first().click();
  await expect(page).toHaveURL(/\/content\/overview/);
  expect(await fundidos(page)).toBe(0);
});
