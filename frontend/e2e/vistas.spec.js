import { test, expect } from '@playwright/test';
import { montarApi, sinApertura, conSesion, USUARIO } from './apiFalsa.js';

// Dentro del panel de cuenta cada vista entra por el lado hacia el que se
// avanza, la anterior se va por el otro y el foco no espera a la animacion

async function abrir(page) {
  await sinApertura(page);
  const sesion = await conSesion(page, { ...USUARIO, gallery_public: true });
  await montarApi(page, {
    ...sesion,
    'GET /favorite/listFav': { favorites: [] },
    'GET /comment/user': { comments: [], user: USUARIO },
  });
  await page.goto('/profile');
  await page.getByRole('button', { name: 'Account settings' }).click();
  await expect(page.locator('.pf-drawer')).toBeVisible();
  await page.waitForTimeout(400);
}

// pulsa y, en el fotograma siguiente, mira que hay en el panel
async function pulsarYMirar(page, selector) {
  return page.evaluate((sel) => new Promise((listo) => {
    document.querySelector(sel).click();
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const vistas = [...document.querySelectorAll('.pf-vistas > *')];
      const panel = document.querySelector('.pf-drawer');
      listo({
        clases: vistas.map((v) => v.className),
        foco: document.activeElement.id,
        barra: panel.scrollWidth > panel.clientWidth,
      });
    }));
  }), selector);
}

test('editar entra desde la derecha con el foco ya en el primer campo', async ({ page }) => {
  await abrir(page);
  const a = await pulsarYMirar(page, '#pf-edit-btn');
  expect(a.clases.some((c) => c.includes('pf-vista-adelante-enter-active'))).toBe(true);
  expect(a.clases.some((c) => c.includes('pf-vista-adelante-leave-active'))).toBe(true);
  expect(a.foco).toBe('perfil-name');
  expect(a.barra).toBe(false);
  await page.waitForTimeout(500);
  expect(await page.locator('.pf-vistas > *').count()).toBe(1);
  await expect(page.locator('#perfil-name')).toBeFocused();
});

test('volver entra desde la izquierda y deja el foco en el boton de origen', async ({ page }) => {
  await abrir(page);
  await page.locator('#pf-pwd-btn').click();
  await page.waitForTimeout(500);
  const a = await pulsarYMirar(page, '.pf-drawer__head .pf-icon-btn');
  expect(a.clases.some((c) => c.includes('pf-vista-atras-enter-active'))).toBe(true);
  expect(a.foco).toBe('pf-pwd-btn');
  await page.waitForTimeout(500);
  expect(await page.locator('.pf-vistas > *').count()).toBe(1);
});

test('con movimiento reducido cambia de vista sin animacion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page);
  await page.locator('#pf-delete-btn').click();
  await page.waitForTimeout(50);
  expect(await page.locator('.pf-vistas > *').count()).toBe(1);
  await expect(page.locator('#pf-delete-confirm')).toBeFocused();
});
