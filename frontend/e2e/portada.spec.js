import { test, expect } from '@playwright/test';
import { montarApi, sinApertura, conSesion } from './apiFalsa.js';

// La portada en movimiento: las cuatro salas del invitado, y las secciones
// del jugador que entran al llegar y cambian sin vaciarse

const juego = (id) => ({
  id, name: 'Game ' + id, imge_url: 'https://media.rawg.io/media/games/' + id + '.jpg', release_date: '2027-05-01', rating: 4, metacritic: 80,
});
const tanda = (desde, n = 5) => ({ games: Array.from({ length: n }, (_, i) => juego(desde + i)), count: 15 });

async function comoInvitado(page) {
  await sinApertura(page);
  await montarApi(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Every game gets a room.' })).toBeAttached();
}

// la obra, quieta y justo encima del hueco de su sala
async function colgadaEn(page, n) {
  await expect.poll(() => page.evaluate((i) => {
    const o = document.querySelector('.cs-work__hang').getBoundingClientRect();
    const h = document.querySelectorAll('.cs-slot')[i].getBoundingClientRect();
    return Math.round(Math.abs(o.left - h.left) + Math.abs(o.top - h.top) + Math.abs(o.width - h.width));
  }, n)).toBeLessThanOrEqual(2);
}

const sala = (page, nombre) => page.getByRole('group', { name: 'Pick a room' }).getByRole('button', { name: nombre });

test('la obra pasa sola de Pending a Playing y despues la lleva quien mira', async ({ page }) => {
  await comoInvitado(page);
  await expect(sala(page, /Pending/)).toHaveAttribute('aria-pressed', 'true');
  await sala(page, /Pending/).scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 200);
  await expect(sala(page, /Playing/)).toHaveAttribute('aria-pressed', 'true');
  await colgadaEn(page, 0);

  // cambiar de idea a mitad del vuelo
  await sala(page, /Completed/).click();
  await page.waitForTimeout(250);
  await sala(page, /Paused/).click();
  await page.mouse.wheel(0, 60);
  await expect(sala(page, /Paused/)).toHaveAttribute('aria-pressed', 'true');
  await expect(sala(page, /Completed/)).toHaveAttribute('aria-pressed', 'false');
  await colgadaEn(page, 2);
  await expect(page.locator('.cuelga-marco')).toHaveCount(0);
});

test('si se elige sala antes de la demostracion, no se la lleva a otra', async ({ page }) => {
  await comoInvitado(page);
  await sala(page, /Completed/).click();
  await page.waitForTimeout(3000);
  await expect(sala(page, /Completed/)).toHaveAttribute('aria-pressed', 'true');
  await colgadaEn(page, 3);
});

test('con movimiento reducido la obra cambia de sala sin vuelo', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await comoInvitado(page);
  await expect(sala(page, /Playing/)).toHaveAttribute('aria-pressed', 'true');
  await sala(page, /Paused/).click();
  await expect(sala(page, /Paused/)).toHaveAttribute('aria-pressed', 'true');
  expect(await page.locator('.cs-work__hang').evaluate((e) => e.getAnimations().length + e.parentElement.getAnimations().length)).toBe(0);
  await colgadaEn(page, 2);
});

async function comoJugador(page, filtrado) {
  await sinApertura(page);
  const sesion = await conSesion(page);
  await montarApi(page, {
    ...sesion,
    'GET /favorite/listFav': { favorites: [{ ...juego(900), status: 'jugando' }, { ...juego(901), status: null }] },
    'GET /content/filtered': filtrado || (({ query }) => {
      if (query.ordering === '-metacritic') return tanda(200);
      if (query.dates || query.dateFrom || query.date_from) return tanda(300 + 10 * Number(query.page));
      return { games: [201, 101, 102, 103].map(juego), count: 4 };
    }),
  });
  await page.goto('/');
  await expect(page.locator('.hm-grid--pared > li')).not.toHaveCount(0);
}

const enPared = (page) => page.locator('.hm-grid--pared > li:not(.pared-leave-active) .pz__name');

test('Discover cambia de lista sin vaciarse y la raya se desliza a su pestaña', async ({ page }) => {
  await comoJugador(page);
  const pestana = page.getByRole('tab', { name: 'Acclaimed' });
  await pestana.scrollIntoViewIfNeeded();
  await page.locator('.hm-grid--pared > li', { hasText: 'Game 201' }).evaluate((li) => { li.dataset.misma = 'si'; });
  await pestana.click();
  await expect(enPared(page)).toHaveText(['Game 200', 'Game 201', 'Game 202', 'Game 203', 'Game 204']);
  // la que esta en las dos listas es la misma pieza: se ha deslizado
  await expect(page.locator('.hm-grid--pared > li').nth(1)).toHaveAttribute('data-misma', 'si');
  await expect(page.locator('#hm-discover-panel .hm-grid__skel')).toHaveCount(0);
  await expect(page.locator('.pared-move, .pared-enter-active, .pared-leave-active')).toHaveCount(0);
  const [raya, boton] = await page.evaluate(() => {
    const t = document.querySelector('.hm-tabs');
    const b = t.querySelector('[aria-selected="true"]');
    return [[parseFloat(t.style.getPropertyValue('--raya-x')), Number(t.style.getPropertyValue('--raya-ancho'))], [b.offsetLeft, b.offsetWidth]];
  });
  expect(raya).toEqual(boton);
});

test('cambiando de pestaña deprisa solo cuenta la ultima', async ({ page }) => {
  let soltar;
  const tarde = new Promise((r) => { soltar = r; });
  let normales = 0;
  await comoJugador(page, async ({ query }) => {
    if (query.ordering === '-metacritic') { await tarde; return tanda(200); }
    if (query.ordering === '-added' && !query.dates) normales++;
    return tanda(100 + normales);
  });
  await page.getByRole('tab', { name: 'Acclaimed' }).click();
  await expect(page.locator('.hm-grid--pared')).toHaveClass(/is-espera/);
  await page.getByRole('tab', { name: 'Popular' }).click();
  await expect(page.locator('.hm-grid--pared')).not.toHaveClass(/is-espera/);
  soltar();
  await page.waitForTimeout(400);
  await expect(enPared(page).first()).not.toHaveText('Game 200');
});

test('todo acaba a la vista y al volver a la portada no entra otra vez', async ({ page }) => {
  await comoJugador(page);
  await expect(page.locator('.hm-rows > li[data-entra]')).not.toHaveCount(0);
  await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
  await expect(page.locator('[data-entra="espera"]')).toHaveCount(0);
  await page.waitForTimeout(1600);
  const apagadas = await page.locator('.hm-grid > li, .hm-rows > li').evaluateAll((l) => l.filter((x) => getComputedStyle(x).opacity !== '1' || getComputedStyle(x).transform !== 'none').length);
  expect(apagadas).toBe(0);
  const pie = page.getByRole('contentinfo');
  await pie.getByRole('link', { name: 'Privacy policy' }).click();
  await expect(page).toHaveURL(/privacidad/);
  await pie.getByRole('link', { name: 'Home' }).click();
  await expect(page.locator('.hm-rows > li')).not.toHaveCount(0);
  await expect(page.locator('[data-entra="espera"]')).toHaveCount(0);
});

test('los proximos lanzamientos pasan de pagina hacia el lado de la flecha', async ({ page }) => {
  await comoJugador(page);
  const columna = page.locator('.hm-col').last();
  const antes = await columna.locator('.hm-row__name').first().textContent();
  await columna.getByRole('button', { name: 'Later releases' }).click();
  await expect(columna.locator('.hm-row__name').first()).not.toHaveText(antes);
  await expect(columna.locator('.hm-rows')).toHaveAttribute('style', /--lado: 1/);
  await columna.getByRole('button', { name: 'Earlier releases' }).click();
  await expect(columna.locator('.hm-row__name').first()).toHaveText(antes);
  await expect(columna.locator('.hm-rows')).toHaveAttribute('style', /--lado: -1/);
});
