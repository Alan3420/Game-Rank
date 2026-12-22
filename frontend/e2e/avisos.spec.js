import { test, expect } from '@playwright/test';
import { montarApi, sinApertura, conSesion } from './apiFalsa.js';

// Con el dedo, un aviso se aparta hacia un lado: sigue al dedo, se apaga al
// alejarse y al soltar decide por distancia o velocidad. Si no llega, vuelve

async function conAviso(page) {
  await sinApertura(page);
  const sesion = await conSesion(page);
  await montarApi(page, sesion);
  await page.addInitScript(() => {
    localStorage.setItem('flashNotificacion', JSON.stringify({ type: 'error', title: 'Session expired', message: 'Sign in again to continue.' }));
  });
  await page.goto('/privacidad');
  const aviso = page.locator('.toast');
  await expect(aviso).toBeVisible();
  await page.waitForTimeout(400);
  const caja = await aviso.boundingBox();
  return { aviso, caja };
}

async function dedos(page) {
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

const estado = (aviso) => aviso.evaluate((e) => ({
  x: Math.round(new DOMMatrixReadOnly(getComputedStyle(e).transform).m41),
  opacidad: Number(getComputedStyle(e).opacity),
}));

test.describe('con el dedo', () => {
  test.skip(({ isMobile }) => !isMobile, 'el gesto es tactil');

  test('sigue al dedo, se apaga al alejarse y, soltado parado a medio camino, vuelve', async ({ page }) => {
    const { aviso, caja } = await conAviso(page);
    const dedo = await dedos(page);
    const y = caja.y + caja.height / 2;
    await dedo(caja.x + 60, y, caja.x + 100, y, { suelta: false });
    // al principio sigue opaco: no deja leer la pagina por detras
    const corto = await estado(aviso);
    expect(corto.x).toBeGreaterThan(20);
    expect(corto.opacidad).toBe(1);
    await dedo(caja.x + 100, y, caja.x + 180, y, { pasos: 6, suelta: false });
    const medio = await estado(aviso);
    expect(medio.x).toBeGreaterThan(100);
    expect(medio.opacidad).toBeLessThan(1);
    await dedo(caja.x + 180, y, caja.x + 180, y, { pasos: 1, quieto: 150 });
    await expect.poll(() => estado(aviso)).toEqual({ x: 0, opacidad: 1 });
    await expect(aviso).toHaveCount(1);
  });

  test('cogido mientras vuelve, se para bajo el dedo y sigue desde alli', async ({ page }) => {
    const { aviso, caja } = await conAviso(page);
    const dedo = await dedos(page);
    const y = caja.y + caja.height / 2;
    await dedo(caja.x + 60, y, caja.x + 200, y, { pasos: 10, quieto: 150 });
    await page.waitForTimeout(40);
    // solo apoyar el dedo lo para
    await dedo(caja.x + 100, y, caja.x + 100, y, { pasos: 0, suelta: false });
    const parado = (await estado(aviso)).x;
    expect(parado).toBeGreaterThan(10);
    await page.waitForTimeout(150);
    expect((await estado(aviso)).x).toBe(parado);
    // y al arrastrar parte de ahi, sin saltar a cero
    await dedo(caja.x + 100, y, caja.x + 130, y, { pasos: 3, suelta: false });
    expect((await estado(aviso)).x).toBeGreaterThan(parado);
    await dedo(caja.x + 130, y, caja.x + 130, y, { pasos: 1, quieto: 150 });
    await expect.poll(() => estado(aviso)).toEqual({ x: 0, opacidad: 1 });
  });

  test('un toque que lo para sin arrastrar lo deja volver', async ({ page }) => {
    const { aviso, caja } = await conAviso(page);
    const dedo = await dedos(page);
    const y = caja.y + caja.height / 2;
    await dedo(caja.x + 60, y, caja.x + 200, y, { pasos: 10, quieto: 150 });
    await page.waitForTimeout(40);
    await dedo(caja.x + 100, y, caja.x + 100, y, { pasos: 0 });
    await expect.poll(() => estado(aviso)).toEqual({ x: 0, opacidad: 1 });
    await expect(aviso).toHaveCount(1);
  });

  test('pasado un tercio se descarta hacia ese lado', async ({ page }) => {
    const { aviso, caja } = await conAviso(page);
    const dedo = await dedos(page);
    const y = caja.y + caja.height / 2;
    await dedo(caja.x + caja.width - 40, y, caja.x + caja.width * 0.45 - 40, y, { pasos: 14, quieto: 120 });
    await expect(aviso).toHaveCount(0);
  });

  test('un golpe rapido corto tambien lo descarta', async ({ page }) => {
    const { aviso, caja } = await conAviso(page);
    const dedo = await dedos(page);
    const y = caja.y + caja.height / 2;
    await dedo(caja.x + 80, y, caja.x + 150, y, { pasos: 4, ms: 8 });
    await expect(aviso).toHaveCount(0);
  });

  test('arrastrar en vertical no lo mueve', async ({ page }) => {
    const { aviso, caja } = await conAviso(page);
    const dedo = await dedos(page);
    await dedo(caja.x + 100, caja.y + 20, caja.x + 110, caja.y + 90, { suelta: false });
    expect((await estado(aviso)).x).toBe(0);
    await dedo(caja.x + 110, caja.y + 90, caja.x + 110, caja.y + 90, { pasos: 1 });
    await expect(aviso).toHaveCount(1);
  });

  test('el aspa sigue cerrando con un toque', async ({ page }) => {
    const { aviso } = await conAviso(page);
    await page.getByRole('button', { name: 'Dismiss: Session expired' }).tap();
    await expect(aviso).toHaveCount(0);
  });
});

test('con el raton no se arrastra', async ({ page, isMobile }) => {
  test.skip(isMobile, 'solo escritorio');
  const { aviso, caja } = await conAviso(page);
  const y = caja.y + caja.height / 2;
  await page.mouse.move(caja.x + 60, y);
  await page.mouse.down();
  await page.mouse.move(caja.x + 200, y, { steps: 8 });
  expect((await estado(aviso)).x).toBe(0);
  await page.mouse.up();
  await expect(aviso).toHaveCount(1);
});
