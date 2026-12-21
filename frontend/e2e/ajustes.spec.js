import { test, expect } from '@playwright/test';
import { montarApi, sinApertura, conSesion, USUARIO } from './apiFalsa.js';

// En el movil el panel de ajustes se cierra arrastrandolo con el dedo

test.skip(({ isMobile }) => !isMobile, 'gesto con el dedo');

async function abrir(page) {
  await sinApertura(page);
  const sesion = await conSesion(page, { ...USUARIO, gallery_public: true });
  await montarApi(page, {
    ...sesion,
    'GET /favorite/listFav': { favorites: [] },
    'GET /comment/user': { comments: [], user: USUARIO },
  });
  await page.goto('/profile');
  await page.getByRole('button', { name: 'Account settings' }).tap();
  await expect(page.locator('.pf-drawer')).toBeVisible();
  await page.waitForTimeout(400);
  const cdp = await page.context().newCDPSession(page);
  const toque = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  return async function dedo(x0, y0, x1, y1, { pasos = 10, ms = 16, quieto = 0, suelta = true } = {}) {
    await toque('touchStart', x0, y0);
    for (let i = 1; i <= pasos; i++) {
      await toque('touchMove', x0 + (x1 - x0) * i / pasos, y0 + (y1 - y0) * i / pasos);
      await page.waitForTimeout(ms);
    }
    if (quieto) await page.waitForTimeout(quieto);
    if (suelta) await toque('touchEnd');
  };
}

const desplazado = (page) => page.locator('.pf-drawer').evaluate((d) => Math.round(new DOMMatrixReadOnly(getComputedStyle(d).transform).m41));

test('sigue al dedo y, si se suelta parado a medio camino, vuelve a su sitio', async ({ page }) => {
  const dedo = await abrir(page);
  await dedo(100, 500, 220, 500, { suelta: false });
  expect(await desplazado(page)).toBeGreaterThan(100);
  const fondo = await page.locator('.pf-drawer-overlay').evaluate((c) => getComputedStyle(c).backgroundColor);
  expect(fondo).not.toBe('rgba(10, 8, 6, 0.62)');
  await page.waitForTimeout(200);
  await dedo(220, 500, 220, 500, { pasos: 1, quieto: 0 });
  await expect.poll(() => desplazado(page)).toBe(0);
  await expect(page.locator('.pf-drawer')).toBeVisible();
  await expect(page.locator('.es-arrastre')).toHaveCount(0);
});

test('un gesto rapido lo cierra y el foco vuelve al boton', async ({ page }) => {
  const dedo = await abrir(page);
  await dedo(60, 500, 200, 500, { pasos: 6, ms: 12 });
  await expect(page.locator('.pf-drawer')).toHaveCount(0);
  await expect(page.locator('#pf-settings-btn')).toBeFocused();
});

test('hacia dentro apenas cede, y en vertical ni el panel ni la pagina se mueven', async ({ page }) => {
  const dedo = await abrir(page);
  await dedo(300, 500, 60, 500, { suelta: false });
  expect(await desplazado(page)).toBeGreaterThan(-15);
  await dedo(60, 500, 60, 500, { pasos: 1 });
  await expect.poll(() => desplazado(page)).toBe(0);
  await dedo(200, 600, 205, 250);
  await dedo(15, 600, 15, 250);
  await page.waitForTimeout(300);
  expect(await desplazado(page)).toBe(0);
  expect(await page.evaluate(() => scrollY)).toBe(0);
});
