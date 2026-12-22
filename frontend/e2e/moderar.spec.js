import { test, expect } from '@playwright/test';
import { montarApi, sinApertura, conSesion, USUARIO } from './apiFalsa.js';

// Moderacion: la fila borrada se apaga y las de debajo suben a ocupar su hueco.
// Filtrar sigue siendo inmediato

const comentarios = Array.from({ length: 6 }, (_, i) => ({
  id_comment: 100 + i, id_user: 50 + i, username: 'User' + i, user_last_name: 'Last', nickname: 'u' + i,
  id_game_api: 3000 + i, rating: 3, description: 'Comment number ' + i, date_of_comment: '2026-01-0' + (i + 1),
}));

async function moderar(page) {
  await sinApertura(page);
  const sesion = await conSesion(page, { ...USUARIO, role: 'admin' });
  await montarApi(page, {
    ...sesion,
    'GET /comment/all': { comments: comentarios },
    'DELETE /comment/delete/*': { message: 'ok' },
  });
  await page.goto('/admin/comments');
  await expect(page.locator('tbody tr')).toHaveCount(6);
}

async function borrar(page, quien) {
  await page.getByRole('button', { name: 'Delete comment by ' + quien }).click();
  await page.getByRole('button', { name: 'Delete comment', exact: true }).click();
}

// anima la fila que sale o alguna de las que suben
const enMarcha = (page) => page.evaluate(() =>
  [...document.querySelectorAll('tbody tr')].reduce((n, tr) => n + tr.getAnimations().filter((a) => a.playState === 'running').length, 0));

test('la fila borrada se apaga y las de debajo suben', async ({ page }) => {
  await moderar(page);
  await page.evaluate(() => {
    window.__subidas = 0;
    const animar = Element.prototype.animate;
    Element.prototype.animate = function (kf, op) {
      if (this.tagName === 'TR' && JSON.stringify(kf).includes('translateY')) window.__subidas++;
      return animar.call(this, kf, op);
    };
  });
  // las que suben son las de debajo que se ven en pantalla
  const aLaVista = await page.locator('tbody tr').evaluateAll((filas) => filas.slice(2).filter((f) => f.getBoundingClientRect().top <= innerHeight).length);
  await borrar(page, 'User1');
  const fila = page.locator('tr', { hasText: 'Comment number 1' });
  await expect.poll(() => fila.evaluate((e) => Number(getComputedStyle(e).opacity)).catch(() => 0)).toBeLessThan(1);
  await expect(fila).toHaveCount(0);
  await expect(page.locator('tbody tr')).toHaveCount(5);
  expect(aLaVista).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.__subidas)).toBe(aLaVista);
  await expect.poll(() => enMarcha(page)).toBe(0);
  const huecos = await page.locator('tbody tr').evaluateAll((filas) => filas.map((f) => getComputedStyle(f).transform));
  expect(huecos.every((t) => t === 'none')).toBe(true);
  await expect(page.getByRole('button', { name: 'Delete comment by User2' })).toBeVisible();
});

test('filtrar no anima nada', async ({ page }) => {
  await moderar(page);
  await page.getByRole('searchbox', { name: /Search comments/ }).fill('number 3');
  await expect(page.locator('tbody tr')).toHaveCount(1);
  expect(await enMarcha(page)).toBe(0);
});

test('con movimiento reducido la fila se va al momento', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await moderar(page);
  await borrar(page, 'User1');
  await expect(page.locator('tbody tr')).toHaveCount(5);
  expect(await enMarcha(page)).toBe(0);
});

test('en usuarios tambien se apaga la fila borrada', async ({ page }) => {
  const usuarios = Array.from({ length: 4 }, (_, i) => ({
    id_user: 60 + i, name: 'Name' + i, last_name: 'Last', nickname: 'n' + i, email: 'n' + i + '@example.com', role: 'user', date_of_registration: '2026-01-01',
  }));
  await sinApertura(page);
  const sesion = await conSesion(page, { ...USUARIO, role: 'admin' });
  await montarApi(page, { ...sesion, 'GET /settings/options': { users: usuarios }, 'DELETE /settings/options': { message: 'ok' } });
  await page.goto('/admin/users');
  await expect(page.locator('tbody tr')).toHaveCount(4);
  await page.getByRole('button', { name: 'Delete Name1 Last' }).click();
  await page.getByRole('button', { name: 'Delete user', exact: true }).click();
  const fila = page.locator('tr', { hasText: 'n1@example.com' });
  await expect.poll(() => fila.evaluate((e) => Number(getComputedStyle(e).opacity)).catch(() => 0)).toBeLessThan(1);
  await expect(page.locator('tbody tr')).toHaveCount(3);
});
