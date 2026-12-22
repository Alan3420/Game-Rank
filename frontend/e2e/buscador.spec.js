import { test, expect } from '@playwright/test';
import { montarApi, sinApertura, conSesion } from './apiFalsa.js';

// En el movil el buscador baja desde la cabecera sobre la pagina, sin empujarla

test.skip(({ isMobile }) => !isMobile, 'el buscador plegado solo existe en el movil');

async function entrar(page) {
  await sinApertura(page);
  const sesion = await conSesion(page);
  await montarApi(page, sesion);
  await page.goto('/privacidad');
  const alto = await page.locator('.sh-top').evaluate((e) => e.offsetHeight);
  return { alto, boton: page.locator('.sh-search-toggle'), campo: page.getByRole('searchbox', { name: 'Search games' }) };
}

test('baja sin mover la cabecera ni la pagina, y se pliega al tocar fuera', async ({ page }) => {
  const { alto, boton, campo } = await entrar(page);
  await expect(campo).toBeHidden();
  const yTitulo = await page.locator('main h1').first().evaluate((e) => e.getBoundingClientRect().top);

  await boton.tap();
  await expect(campo).toBeFocused();
  await expect(boton).toHaveAttribute('aria-expanded', 'true');
  await expect(boton).toHaveAccessibleName('Close search');
  await page.waitForTimeout(400);
  expect(await page.locator('.sh-top').evaluate((e) => e.offsetHeight)).toBe(alto);
  expect(await page.locator('main h1').first().evaluate((e) => e.getBoundingClientRect().top)).toBe(yTitulo);
  await expect(campo).toBeVisible();

  await page.touchscreen.tap(200, 600);
  await expect(boton).toHaveAttribute('aria-expanded', 'false');
  await expect(campo).toBeHidden();
});

test('a medio abrir se puede cerrar, y Escape devuelve el foco al boton', async ({ page }) => {
  const { boton, campo } = await entrar(page);
  await boton.tap();
  await boton.tap();
  await expect(boton).toHaveAttribute('aria-expanded', 'false');
  await expect(boton).toBeFocused();
  await expect(campo).toBeHidden();

  await boton.tap();
  await expect(campo).toBeFocused();
  await campo.press('Escape');
  await expect(boton).toBeFocused();
  await expect(campo).toBeHidden();
});

test('buscar lleva al catalogo y pliega el buscador', async ({ page }) => {
  const { boton, campo } = await entrar(page);
  await boton.tap();
  await campo.fill('zelda');
  await campo.press('Enter');
  await expect(page).toHaveURL(/\/content\/overview\?.*q=zelda/);
  await expect(boton).toHaveAttribute('aria-expanded', 'false');
});

// un boton y un campo en la pagina que dejan rastro al pulsarlos
async function sembrar(page) {
  await page.evaluate(() => {
    window.__pulsos = 0;
    const caja = document.createElement('div');
    caja.style.cssText = 'position:fixed;left:16px;right:16px;bottom:120px;display:flex;gap:12px;z-index:1';
    caja.innerHTML = '<button id="cebo" style="flex:1;height:56px">cebo</button><input id="campo-cebo" style="flex:1;height:56px">';
    document.querySelector('main').append(caja);
    document.getElementById('cebo').addEventListener('click', () => { window.__pulsos++; });
  });
  return { cebo: page.locator('#cebo'), campoCebo: page.locator('#campo-cebo'), pulsos: () => page.evaluate(() => window.__pulsos) };
}

test('el toque que lo pliega no pulsa lo de debajo; el siguiente si', async ({ page }) => {
  const { boton, campo } = await entrar(page);
  const { cebo, campoCebo, pulsos } = await sembrar(page);
  await boton.tap();
  await expect(campo).toBeFocused();
  await cebo.tap();
  await expect(boton).toHaveAttribute('aria-expanded', 'false');
  await page.waitForTimeout(200);
  expect(await pulsos()).toBe(0);
  await cebo.tap();
  expect(await pulsos()).toBe(1);

  // tampoco se lleva el foco un campo de la pagina
  await boton.tap();
  await expect(campo).toBeFocused();
  await campoCebo.tap();
  await expect(boton).toHaveAttribute('aria-expanded', 'false');
  await expect(campoCebo).not.toBeFocused();
  await campoCebo.tap();
  await expect(campoCebo).toBeFocused();

  // la cabecera sigue respondiendo con el buscador abierto
  await boton.tap();
  await expect(campo).toBeFocused();
  await page.getByRole('link', { name: 'Game Rank home' }).tap();
  await expect(page).not.toHaveURL(/privacidad/);
});

test('si el dedo se arrastra y no hay clic, el siguiente toque funciona', async ({ page }) => {
  const { boton } = await entrar(page);
  const { cebo, pulsos } = await sembrar(page);
  await boton.tap();
  await expect(boton).toHaveAttribute('aria-expanded', 'true');
  // bajar en un sitio y subir en otro
  await page.mouse.move(30, 300);
  await page.mouse.down();
  await page.mouse.move(30, 360);
  await page.mouse.up();
  await expect(boton).toHaveAttribute('aria-expanded', 'false');
  await page.waitForTimeout(100);
  await cebo.tap();
  expect(await pulsos()).toBe(1);
});
