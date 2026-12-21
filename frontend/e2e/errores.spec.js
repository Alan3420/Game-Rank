import { test, expect } from '@playwright/test';
import { montarApi, sinApertura, con } from './apiFalsa.js';

// Los errores de los formularios abren su hueco en vez de empujar de golpe

test.beforeEach(async ({ page }) => {
  await sinApertura(page);
});

// envia vacio y mide la pista y el boton dos fotogramas despues
async function enviarVacio(page) {
  await expect(page.locator('.au-submit')).toBeVisible();
  await page.waitForTimeout(300);
  return page.evaluate(() => new Promise((listo) => {
    const boton = document.querySelector('.au-submit');
    const antes = boton.getBoundingClientRect().top;
    document.querySelector('.au-form').requestSubmit();
    requestAnimationFrame(() => requestAnimationFrame(() => {
      listo({ antes, boton: boton.getBoundingClientRect().top, pista: document.querySelector('#email-hint').getBoundingClientRect().height });
    }));
  }));
}

test('las pistas de error crecen y el boton baja poco a poco', async ({ page }) => {
  await montarApi(page);
  await page.goto('/login');
  const a = await enviarVacio(page);
  await expect(page.locator('#email-hint')).toHaveText('Enter your email.');
  await page.waitForTimeout(500);
  const fin = await page.evaluate(() => ({
    boton: document.querySelector('.au-submit').getBoundingClientRect().top,
    pista: document.querySelector('#email-hint').getBoundingClientRect().height,
    opacidad: getComputedStyle(document.querySelector('#email-hint')).opacity,
  }));
  expect(a.pista).toBeLessThan(fin.pista);
  expect(a.boton).toBeGreaterThanOrEqual(a.antes);
  expect(a.boton).toBeLessThan(fin.boton);
  expect(fin.pista).toBeGreaterThan(15);
  expect(fin.opacidad).toBe('1');
});

test('el aviso del servidor abre su sitio y queda completo', async ({ page }) => {
  await montarApi(page, { 'POST /user/login': con(401, { message: 'Correo electronico o contraseña incorrectos' }) });
  await page.goto('/login');
  await page.locator('#email').fill('ada@gmail.com');
  await page.locator('#passwd').fill('equivocada1');
  await page.locator('#passwd').press('Enter');
  await expect(page.locator('.au-alert')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(500);
  expect(await page.locator('.au-alert').evaluate((e) => {
    const s = getComputedStyle(e);
    return [s.paddingTop, s.opacity, e.scrollHeight <= e.clientHeight + 1];
  })).toEqual(['12px', '1', true]);
});

test('con movimiento reducido el error aparece entero de una vez', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await montarApi(page);
  await page.goto('/login');
  const a = await enviarVacio(page);
  expect(a.pista).toBeGreaterThan(15);
});
