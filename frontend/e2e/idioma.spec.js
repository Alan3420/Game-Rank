import { test, expect } from '@playwright/test';
import { montarApi, sinApertura, conSesion, USUARIO } from './apiFalsa.js';

// El idioma de la interfaz: se cambia desde la cabecera (escritorio e
// invitados), desde el menu de la cuenta (movil) o desde los ajustes, se
// recuerda en este dispositivo y, sin eleccion previa, manda el navegador

const guardado = (page) => page.evaluate(() => localStorage.getItem('gr-idioma'));
const lang = (page) => page.evaluate(() => document.documentElement.lang);

async function conCuenta(page) {
  await sinApertura(page);
  const sesion = await conSesion(page, { ...USUARIO, gallery_public: true });
  await montarApi(page, {
    ...sesion,
    'GET /favorite/listFav': { favorites: [] },
    'GET /comment/user': { comments: [], user: USUARIO },
  });
}

test('un invitado cambia a espanol desde la cabecera y se recuerda al volver', async ({ page }) => {
  await sinApertura(page);
  await montarApi(page, {});
  await page.goto('/terminos');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Terms and Conditions');

  await page.getByRole('button', { name: 'Language: English. Switch language to Español' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Términos y condiciones');
  await expect(page.getByRole('heading', { name: 'Aceptación de los términos' })).toBeVisible();
  await expect(page.locator('.sh-top').getByText('Iniciar sesión', { exact: true }).first()).toBeAttached();
  expect(await lang(page)).toBe('es');
  expect(await guardado(page)).toBe('es');
  await expect(page).toHaveTitle('Game Rank - Términos y condiciones');

  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Términos y condiciones');
  await expect(page.getByRole('button', { name: 'Idioma: Español. Cambiar el idioma a English' })).toBeVisible();
});

test('el indice legal y su seccion activa siguen al idioma', async ({ page, isMobile }) => {
  test.skip(isMobile, 'el indice lateral solo se ve en escritorio');
  await sinApertura(page);
  await montarApi(page, {});
  await page.goto('/privacidad');
  await page.getByRole('button', { name: /Switch language to Español/ }).click();
  const indice = page.getByRole('navigation', { name: 'Contenido' });
  await expect(indice.getByRole('link', { name: /Almacenamiento en tu navegador/ })).toBeVisible();
  await expect(page.getByText('Recuerda el idioma que elegiste para la interfaz', { exact: false })).toBeAttached();
  await indice.getByRole('link', { name: /Tus derechos/ }).click();
  await expect(indice.getByRole('link', { name: /Tus derechos/ })).toHaveAttribute('aria-current', 'location');
});

test.describe('con el navegador en espanol', () => {
  test.use({ locale: 'es-ES' });

  test('sin eleccion previa la web sale en espanol', async ({ page }) => {
    await sinApertura(page);
    await montarApi(page, {});
    await page.goto('/terminos');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Términos y condiciones');
    expect(await lang(page)).toBe('es');
    expect(await guardado(page)).toBeNull();
  });

  test('la eleccion guardada manda sobre el navegador', async ({ page }) => {
    await sinApertura(page);
    await page.addInitScript(() => localStorage.setItem('gr-idioma', 'en'));
    await montarApi(page, {});
    await page.goto('/terminos');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Terms and Conditions');
    expect(await lang(page)).toBe('en');
  });
});

test('en escritorio la cuenta tambien lo tiene en la cabecera, y en ajustes se elige', async ({ page, isMobile }) => {
  test.skip(isMobile, 'en el movil va en el menu de la cuenta');
  await conCuenta(page);
  await page.goto('/profile');
  await page.getByRole('button', { name: /Switch language to Español/ }).click();
  await expect(page.getByRole('button', { name: 'Ajustes de la cuenta' })).toBeVisible();

  await page.getByRole('button', { name: 'Ajustes de la cuenta' }).click();
  const ajustes = page.getByRole('group', { name: 'Idioma' });
  await expect(ajustes.getByRole('radio', { name: 'Español' })).toBeChecked();
  await ajustes.getByRole('radio', { name: 'English' }).check();
  await expect(page.getByRole('heading', { name: 'Account settings' })).toBeVisible();
  await expect(ajustes).toHaveCount(0);
  await expect(page.getByRole('group', { name: 'Language' }).getByRole('radio', { name: 'English' })).toBeChecked();
  expect(await guardado(page)).toBe('en');
});

test('en el movil, con cuenta, el idioma va en el menu de la cuenta', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'solo movil');
  await conCuenta(page);
  await page.goto('/profile');
  await expect(page.locator('.sh-idioma')).toBeHidden();

  await page.getByRole('button', { name: 'Ada, account menu' }).tap();
  const opcion = page.locator('.sh-menu__item--idioma');
  await expect(opcion).toBeVisible();
  await expect(opcion).toHaveText('Español');
  await opcion.tap();
  await expect(page.getByRole('button', { name: 'Ajustes de la cuenta' })).toBeVisible();
  expect(await guardado(page)).toBe('es');
});

test('en el movil, sin cuenta, el idioma sigue en la cabecera', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'solo movil');
  await sinApertura(page);
  await montarApi(page, {});
  await page.goto('/terminos');
  const boton = page.getByRole('button', { name: /Switch language to Español/ });
  await expect(boton).toBeVisible();
  await boton.tap();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Términos y condiciones');
});

test('las cifras y los plurales siguen al idioma', async ({ page }) => {
  await sinApertura(page);
  await page.addInitScript(() => localStorage.setItem('gr-idioma', 'es'));
  const sesion = await conSesion(page);
  const juegos = Array.from({ length: 6 }, (_, i) => ({ id: 500 + i, name: 'Juego ' + i, imge_url: 'https://media.rawg.io/media/games/' + i + '.jpg', release_date: '2020-01-0' + (i + 1) }));
  await montarApi(page, {
    ...sesion,
    'GET /content/catalog': { games: juegos, count: 12345 },
    'GET /favorite/check/*': { is_favorite: false },
  });
  await page.goto('/content/overview');
  await expect(page.locator('.cat-sub')).toContainText('12.345 juegos');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Catálogo');
});

// La transicion: en la vista abierta el texto pasa por jeroglificos (U+E000..)
// y acaba exactamente como si la pagina se hubiera abierto en el otro idioma
const GLIFOS = /[\uE000-\uE01B]/;
const textoVisible = (page) => page.evaluate(() => document.body.innerText);

test('al cambiar de idioma el texto se descifra y acaba igual que al recargar', async ({ page }) => {
  await sinApertura(page);
  await montarApi(page, {});
  await page.goto('/terminos');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Terms and Conditions');

  await page.locator('.sh-idioma').click();
  await expect.poll(async () => GLIFOS.test(await textoVisible(page)), { timeout: 1000, intervals: [30] }).toBe(true);
  await expect.poll(async () => GLIFOS.test(await textoVisible(page)), { timeout: 4000 }).toBe(false);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Términos y condiciones');

  // lo que estaba fuera de la pantalla espera el texto viejo hasta que acaba el
  // cambio (por si entra con el scroll) y entonces pasa al nuevo de golpe
  await expect(page.locator('.skip-link')).toHaveText('Saltar al contenido');
  const final = await textoVisible(page);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Términos y condiciones');
  expect(final).toBe(await textoVisible(page));
});

test('con movimiento reducido el idioma cambia de golpe, sin glifos', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await sinApertura(page);
  await montarApi(page, {});
  await page.goto('/terminos');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Terms and Conditions');

  await page.locator('.sh-idioma').click();
  expect(await page.getByRole('heading', { level: 1 }).textContent()).toBe('Términos y condiciones');
  expect(GLIFOS.test(await textoVisible(page))).toBe(false);
});

// el cambio de tema fotografia la pagina y la foto no se mueve: el descifrado
// tiene que haber acabado antes de hacerla
for (const [cuando, primero, segundo] of [['a medio descifrar', '.sh-idioma', '.sh-theme'], ['con el interruptor cargando', '.sh-theme', '.sh-idioma']]) {
  test('cambiar de tema ' + cuando + ' no deja jeroglificos en la foto', async ({ page, isMobile }) => {
    test.skip(isMobile, 'en movil el tema va dentro del menu de la cuenta');
    await page.addInitScript(() => {
      const real = document.startViewTransition.bind(document);
      document.startViewTransition = (f) => {
        window.__foto = (document.body.innerText.match(/[\uE000-\uE01B]/g) || []).length;
        return real(f);
      };
    });
    await sinApertura(page);
    await montarApi(page, {});
    await page.goto('/terminos');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Terms and Conditions');

    await page.locator('.sh-top ' + primero).click();
    await page.waitForTimeout(150);
    // la cabecera se ensancha mientras se descifra: se pulsa donde este
    await page.locator('.sh-top ' + segundo).click({ force: true });
    await expect.poll(() => page.evaluate(() => window.__foto)).toBe(0);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Términos y condiciones');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });
}
