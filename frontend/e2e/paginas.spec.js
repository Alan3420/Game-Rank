import { test, expect } from '@playwright/test';
import { montarApi, sinApertura } from './apiFalsa.js';

// Paginas publicas: legales, 404 y el cambio de tema

test.beforeEach(async ({ page }) => {
  await sinApertura(page);
  await montarApi(page);
});

test('la politica de privacidad es publica y su indice salta a cada seccion', async ({ page }) => {
  await page.goto('/privacidad');
  await expect(page.getByRole('heading', { level: 1, name: 'Privacy Policy' })).toBeVisible();
  await expect(page).toHaveTitle('Game Rank - Privacy policy');

  const indice = page.getByRole('navigation', { name: 'Contents' });
  await indice.getByRole('link', { name: /Your Rights/ }).click();
  await expect(indice.getByRole('link', { name: /Your Rights/ })).toHaveAttribute('aria-current', 'location');
});

test('los terminos enlazan a la politica de privacidad', async ({ page }) => {
  await page.goto('/terminos');
  await expect(page.getByRole('heading', { level: 1, name: 'Terms and Conditions' })).toBeVisible();
  await page.locator('.terminos-hero').getByRole('link', { name: 'Privacy Policy' }).click();
  await expect(page).toHaveURL(/\/privacidad$/);
});

test('una ruta inexistente muestra la pagina 404', async ({ page }) => {
  const respuesta = await page.goto('/no-existe-esta-sala');
  expect(respuesta.ok()).toBe(true);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page).toHaveURL(/no-existe-esta-sala$/);
  await expect(page.getByRole('link', { name: /home|gallery|catalog/i }).first()).toBeVisible();
});

test('el tema cambia y se recuerda al recargar', async ({ page }) => {
  await page.goto('/terminos');
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-theme', 'dark');

  await page.getByRole('button', { name: /Switch to the day gallery/ }).click();
  await expect(html).toHaveAttribute('data-theme', 'light');

  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'light');
  await expect(page.getByRole('button', { name: /Switch to the night gallery/ })).toBeVisible();
});

async function sinRastro(page) {
  await expect(page.locator('html')).not.toHaveClass(/tema-/);
  await expect(page.locator('.tema-efecto')).toHaveCount(0);
  await expect(page.locator('[class*="foco-"]')).toHaveCount(0);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).filter)).toBe('none');
}

test('encender lanza la onda, apagar abre el pozo, y no queda rastro', async ({ page }) => {
  await page.goto('/terminos');
  await expect(page.locator('#tema-impacto-0')).toHaveCount(1);
  const html = page.locator('html');
  await page.getByRole('button', { name: /Switch to the day gallery/ }).click();
  await expect(html).toHaveAttribute('style', /tema-impacto-0/);
  await sinRastro(page);
  await page.getByRole('button', { name: /Switch to the night gallery/ }).click();
  await expect(html).toHaveAttribute('style', /tema-pozo-0/);
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await sinRastro(page);
});

test('al apagar con scroll, lo que se descubre sigue en claro y se mueve con la pagina', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('tema', 'light'));
  await page.goto('/terminos');
  await expect(page.locator('#tema-pozo-0')).toHaveCount(1);
  await page.getByRole('button', { name: /Switch to the night gallery/ }).click();
  await page.waitForFunction(() => document.getAnimations().some((a) => a.animationName === 'tema-hundir'));
  // tambien hay foto de lo que quedaba fuera de la pantalla: main, pie y mas
  const fotos = await page.evaluate(() => new Set(document.getAnimations()
    .map((a) => a.effect.pseudoElement).filter((p) => p && p.startsWith('::view-transition-old(tema-pagina-'))).size);
  expect(fotos).toBeGreaterThan(2);
  const dy = await page.evaluate(async () => {
    scrollTo({ top: 200, behavior: 'instant' });
    await new Promise((listo) => requestAnimationFrame(() => requestAnimationFrame(listo)));
    return parseFloat(getComputedStyle(document.documentElement, '::view-transition-old(tema-pagina-0)').getPropertyValue('--tema-dy'));
  });
  expect(dy).toBeCloseTo(-200, 0);
  await sinRastro(page);
});

test('con movimiento reducido el tema cambia sin onda', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/terminos');
  const estilos = page.evaluate(() => new Promise((listo) => {
    const vistas = [];
    new MutationObserver(() => vistas.push(document.documentElement.style.cssText)).observe(document.documentElement, { attributes: true });
    setTimeout(() => listo(vistas.join(' ')), 1500);
  }));
  await page.getByRole('button', { name: /Switch to the day gallery/ }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  expect(await estilos).not.toContain('filter');
});
