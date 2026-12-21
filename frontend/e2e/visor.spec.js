import { test, expect } from '@playwright/test';
import { montarApi, sinApertura, conSesion } from './apiFalsa.js';

// Las capturas de la ficha se amplian desde su marco y vuelven a el

const captura = (n) => ({ image: 'https://media.rawg.io/media/screenshots/' + n + '.jpg' });

async function abrir(page) {
  await sinApertura(page);
  const sesion = await conSesion(page);
  await montarApi(page, {
    ...sesion,
    'GET /content/overview/*': {
      id: 50, name: 'Game 50', imge_url: null, release_date: '2020-05-01', rating: 4, metacritic: 80, description: '<p>Text.</p>',
      genres: [], movies: [], platforms: [], developers: [], stores: [], team: [], screenshots: [1, 2, 3, 4, 5].map(captura),
    },
    'GET /content/overview/*/saga': [],
    'GET /content/overview/*/adicciones': [],
    'GET /content/overview/*/logros': [],
    'GET /content/overview/*/parecidos': [],
    'GET /comment/game/*': { comments: [], total: 0, has_more: false },
    'GET /comment/avg/*': { game_id: 1, avg_rating: 0 },
    'GET /favorite/check/*': { is_favorite: false },
  });
  await page.goto('/game/50');
  await page.getByRole('button', { name: 'Enlarge screenshot 1' }).scrollIntoViewIfNeeded();
  // en ancho el pasillo se ancla al llegar arriba y lo mueve el scroll
  await page.evaluate(() => scrollBy({ top: document.querySelector('.gx-corridor').getBoundingClientRect().top - (innerWidth < 900 ? 90 : 0), behavior: 'instant' }));
  await page.waitForTimeout(700);
}

const visor = (page) => page.getByRole('dialog', { name: 'Screenshots' });
const cuenta = (page) => visor(page).locator('.vc__n');
const ampliar = (page, n) => page.getByRole('button', { name: 'Enlarge screenshot ' + n }).click();
const ocultas = (page) => page.locator('.gx-piece__ver img[style*="hidden"]');

async function quieta(page) {
  await expect.poll(() => page.evaluate(() => document.querySelector('.vc').getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length)).toBe(0);
}

async function sinRastro(page) {
  await expect(visor(page)).toHaveCount(0);
  await expect(ocultas(page)).toHaveCount(0);
  await expect(page.locator('.vc__obra')).toHaveCount(0);
}

test('se amplia, se pasa con el teclado y vuelve al hueco de la que se estaba viendo', async ({ page }) => {
  await abrir(page);
  await ampliar(page, 1);
  await expect(visor(page)).toBeVisible();
  await expect(ocultas(page)).toHaveCount(1);
  await quieta(page);
  await expect(page.getByRole('button', { name: 'Previous screenshot' })).toBeDisabled();
  // dos seguidas, sin esperar a que llegue la primera
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(cuenta(page)).toHaveText('03');
  // el pasillo de detras se coloca en la tercera
  await expect(page.getByAltText('Game 50, screenshot 3').first()).toHaveAttribute('style', /hidden/);
  await page.keyboard.press('Escape');
  await sinRastro(page);
  const boton = page.getByRole('button', { name: 'Enlarge screenshot 3' });
  await expect(boton).toBeFocused();
  await expect(boton).toBeInViewport({ ratio: 0.6 });
});

test('cerrar a mitad de la subida y con scroll no deja nada a medias', async ({ page }) => {
  await abrir(page);
  for (let i = 0; i < 2; i++) {
    await ampliar(page, 1);
    await page.waitForTimeout(180);
    await page.keyboard.press('Escape');
    await page.evaluate(() => scrollBy({ top: 60, behavior: 'instant' }));
    await sinRastro(page);
    await page.evaluate(() => scrollBy({ top: -60, behavior: 'instant' }));
    await page.waitForTimeout(700);
  }
});

test('con el dedo se arrastra para cerrar y dos toques la acercan', async ({ page }, info) => {
  test.skip(info.project.name !== 'movil', 'gestos tactiles');
  await abrir(page);
  await ampliar(page, 1);
  await quieta(page);
  const cdp = await page.context().newCDPSession(page);
  const toque = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const arrastrar = async (dx, dy) => {
    const { width, height } = page.viewportSize();
    const [x, y] = [width / 2, height / 2];
    await toque('touchStart', x, y);
    for (let i = 1; i <= 10; i++) { await toque('touchMove', x + dx * i / 10, y + dy * i / 10); await page.waitForTimeout(16); }
    // parada antes de soltar: sin impulso
    await page.waitForTimeout(60);
    await toque('touchMove', x + dx, y + dy);
    await toque('touchEnd');
  };
  const obra = visor(page).locator('.vc__obra').first();

  // poco: vuelve a su sitio
  await arrastrar(0, 60);
  await expect(visor(page)).toBeVisible();
  await expect(obra).toHaveCSS('translate', /^(none|0px)$/);

  // dos toques: se acerca y se recorre sin cambiar de captura
  const centro = page.viewportSize();
  for (const t of ['touchStart', 'touchEnd', 'touchStart', 'touchEnd']) await toque(t, centro.width / 2, centro.height / 2);
  await expect(visor(page)).toHaveClass(/is-cerca/);
  await arrastrar(-120, 0);
  await expect(cuenta(page)).toHaveText('01');
  for (const t of ['touchStart', 'touchEnd', 'touchStart', 'touchEnd']) await toque(t, centro.width / 2, centro.height / 2);
  await expect(visor(page)).not.toHaveClass(/is-cerca/);

  await arrastrar(-240, 0);
  await expect(cuenta(page)).toHaveText('02');
  await page.waitForTimeout(500);
  await arrastrar(0, 200);
  await sinRastro(page);
});

test('con movimiento reducido se abre y se cierra sin vuelo', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page);
  await ampliar(page, 2);
  await expect(cuenta(page)).toHaveText('02');
  expect(await page.evaluate(() => document.querySelector('.vc').getAnimations({ subtree: true }).length)).toBe(0);
  await page.getByRole('button', { name: 'Close' }).click();
  await sinRastro(page);
});
