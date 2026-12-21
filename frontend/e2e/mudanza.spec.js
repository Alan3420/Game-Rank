import { test, expect } from '@playwright/test';
import { montarApi, sinApertura, conSesion, con, USUARIO } from './apiFalsa.js';

// Cambiar el estado en la galeria propia muda la obra de sala

const juego = (id, status) => ({
  id, name: 'Game ' + id, imge_url: 'https://media.rawg.io/media/games/' + id + '.jpg', release_date: '2020-05-01', status,
});

async function abrir(page, estado) {
  await sinApertura(page);
  const sesion = await conSesion(page, { ...USUARIO, gallery_public: true });
  await montarApi(page, {
    ...sesion,
    'GET /favorite/listFav': {
      favorites: [
        juego(1, 'jugando'), juego(2, 'jugando'), juego(3, 'pendiente'),
        ...Array.from({ length: 12 }, (_, i) => juego(20 + i, 'pausado')), juego(4, 'completado'), juego(5, null),
      ],
    },
    'GET /comment/user': { comments: [], user: USUARIO },
    'PUT /favorite/status': estado || { message: 'ok' },
    'DELETE /favorite/status/*': { message: 'ok' },
  });
  await page.goto('/profile');
}

const sala = (page, clave) => page.locator('#pf-room-' + clave);
const en = (page, clave, id) => sala(page, clave).locator(`[data-pieza="${id}"]:not(.se-muda)`);

async function cambiar(page, id, opcion) {
  await page.getByRole('button', { name: 'Change status of Game ' + id, exact: true }).click();
  await page.getByRole('menuitemradio', { name: opcion }).click();
}

async function sinRastro(page) {
  await expect(page.locator('.se-muda, .es-mudanza, .mudanza-copia, .cuelga-marco')).toHaveCount(0);
}

test('la obra vuela a la sala de al lado y queda en su sitio', async ({ page }) => {
  await abrir(page);
  await cambiar(page, 1, /Pending/);
  await expect(en(page, 'pendiente', 1)).toHaveClass(/es-mudanza/);
  await page.evaluate(() => scrollBy({ top: 60, behavior: 'instant' }));
  await expect(en(page, 'jugando', 1)).toHaveCount(0);
  await sinRastro(page);
  await expect(en(page, 'pendiente', 1)).toHaveCount(1);
  // con el raton encima la tarjeta se eleva
  await page.mouse.move(2, 2);
  await expect(en(page, 'pendiente', 1).locator('.pz__hang')).toHaveCSS('transform', 'none');
  await expect(sala(page, 'pendiente').locator('.pf-room__n')).toHaveText('2');
  await expect(sala(page, 'jugando').locator('.pf-room__n')).toHaveText('1');
});

test('a una sala fuera de la vista entra por el indice si esta fijo', async ({ page }, info) => {
  await abrir(page);
  await sala(page, 'jugando').scrollIntoViewIfNeeded();
  await cambiar(page, 1, /Completed/);
  if (info.project.name === 'escritorio') await expect(page.locator('.pf-rooms-nav .mudanza-copia')).toHaveCount(1);
  else await expect(en(page, 'completado', 1)).toHaveClass(/es-mudanza/);
  await sinRastro(page);
  await expect(en(page, 'completado', 1)).toHaveCount(1);
  await expect(page.locator('[data-sala="completado"] .pf-rooms-nav__n')).toHaveText('2');
});

test('dos cambios seguidos y vaciar una sala no dejan nada a medias', async ({ page }) => {
  await abrir(page);
  await cambiar(page, 1, /Pending/);
  await cambiar(page, 2, /Pending/);
  await expect(sala(page, 'jugando')).toContainText('Nothing on the wall.');
  await cambiar(page, 1, /Playing/);
  await sinRastro(page);
  await expect(en(page, 'jugando', 1)).toHaveCount(1);
  await expect(en(page, 'pendiente', 2)).toHaveCount(1);
  await expect(page.locator('[data-pieza="1"]')).toHaveCount(1);
});

test('si no se guarda, la obra no se mueve', async ({ page }) => {
  await abrir(page, con(500, {}));
  await cambiar(page, 1, /Pending/);
  await expect(page.locator('.toast-title')).toHaveText('Status not saved');
  await expect(en(page, 'jugando', 1)).toHaveCount(1);
  await sinRastro(page);
});

test('con movimiento reducido cambia de sala sin volar', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page);
  await cambiar(page, 1, /Pending/);
  await expect(en(page, 'pendiente', 1)).toHaveCount(1);
  await expect(page.locator('.es-mudanza, .mudanza-copia')).toHaveCount(0);
});
