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
