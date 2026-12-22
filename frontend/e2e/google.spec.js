import { test, expect } from '@playwright/test';
import { montarApi, sinApertura, conSesion, con, USUARIO, TOKEN, GOOGLE_FALSO } from './apiFalsa.js';

// Acceso con Google. El script de Google es el falso de apiFalsa.js y la API
// decide en que paso esta la cuenta

const BOTON = { name: 'Continue with Google' };
const ENTRA = { message: 'Login exitoso', user: USUARIO, token: TOKEN };

test.beforeEach(async ({ page }) => {
  await sinApertura(page);
});

const pedidas = (llamadas) => llamadas.filter((l) => l.ruta === '/user/google').map((l) => l.cuerpo);

test('una cuenta vinculada entra y vuelve a la pagina que pidio', async ({ page }) => {
  const llamadas = await montarApi(page, {
    'POST /user/google': ENTRA,
    'GET /user/me': { user: USUARIO },
  });
  await page.goto('/login?redirect=/compare');
  await page.getByRole('button', BOTON).click();

  await expect(page).toHaveURL((url) => url.pathname === '/compare', { timeout: 20_000 });
  expect(pedidas(llamadas)).toEqual([{ credential: 'credencial-falsa' }]);
  expect(await page.evaluate(() => localStorage.getItem('token'))).toBe(TOKEN);
});

test('un correo ya registrado pide la contraseña y avisa si no es', async ({ page }) => {
  const llamadas = await montarApi(page, {
    'POST /user/google': ({ cuerpo }) => {
      if (!cuerpo.password) return { step: 'password', email: 'ada@gmail.com' };
      return cuerpo.password === 'analytical1' ? ENTRA : con(403, { message: 'Contraseña incorrecta' });
    },
  });
  await page.goto('/login');
  await page.getByRole('button', BOTON).click();

  await expect(page.getByRole('heading', { name: 'Link your Google account' })).toBeVisible();
  await expect(page.locator('#email')).toBeHidden();
  const clave = page.locator('#google-clave');
  await expect(clave).toBeFocused();

  await clave.fill('equivocada1');
  await page.getByRole('button', { name: 'Link and sign in' }).click();
  await expect(page.locator('.au-alert')).toHaveText('Wrong password.');
  await expect(clave).toHaveValue('');
  await expect(page).toHaveURL(/\/login$/);

  await clave.fill('analytical1');
  await clave.press('Enter');
  await expect(page).toHaveURL((url) => url.pathname === '/', { timeout: 20_000 });
  expect(pedidas(llamadas).at(-1)).toEqual({ credential: 'credencial-falsa', password: 'analytical1' });
});

test('una cuenta nueva elige apodo y acepta los terminos antes de crearse', async ({ page }) => {
  const llamadas = await montarApi(page, {
    'POST /user/google': ({ cuerpo }) => {
      if (!cuerpo.nickname) return { step: 'nickname', email: 'ada@gmail.com', suggested: 'Ada' };
      return cuerpo.nickname === 'Ada' ? con(409, { message: 'Ese nickname ya está en uso' }) : con(201, ENTRA);
    },
  });
  await page.goto('/register');
  await page.getByRole('button', BOTON).click();

  const apodo = page.locator('#google-apodo');
  const crear = page.getByRole('button', { name: 'Create account' });
  await expect(apodo).toHaveValue('Ada');
  await expect(page.locator('#name')).toBeHidden();

  await crear.click();
  await expect(page.locator('.au-alert')).toHaveText('Accept the Terms and Conditions to continue.');
  expect(pedidas(llamadas)).toHaveLength(1);

  await page.locator('#google-terminos').check();
  await crear.click();
  await expect(page.locator('.au-alert')).toContainText(/nickname/i);

  await apodo.fill('ada_l');
  await crear.click();
  await expect(page).toHaveURL((url) => url.pathname === '/', { timeout: 20_000 });
  expect(pedidas(llamadas).at(-1)).toEqual({ credential: 'credencial-falsa', nickname: 'ada_l' });
});

test('cancelar un paso devuelve el formulario y el boton', async ({ page }) => {
  await montarApi(page, { 'POST /user/google': { step: 'password', email: 'ada@gmail.com' } });
  await page.goto('/login');
  await page.getByRole('button', BOTON).click();
  await page.getByRole('button', { name: 'Cancel' }).click();

  await expect(page.locator('#email')).toBeVisible();
  await expect(page.getByRole('button', BOTON)).toBeVisible();
});

test('una credencial caducada vuelve al boton con aviso, sin salir del registro', async ({ page }) => {
  await montarApi(page, { 'POST /user/google': con(400, { message: 'La credencial de Google no es válida' }) });
  await page.goto('/register');
  await page.getByRole('button', BOTON).click();

  await expect(page.locator('.au-alert')).toHaveText('The Google sign-in expired. Press the button again.');
  await expect(page).toHaveURL(/\/register$/);
});

test('el boton sigue el tema y el idioma', async ({ page }) => {
  await montarApi(page);
  await page.goto('/login');
  const estilo = () => page.evaluate(() => window.__botonGoogle);
  await expect.poll(async () => (await estilo())?.theme).toBe('filled_black');
  expect((await estilo()).locale).toBe('en');

  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
  await expect.poll(async () => (await estilo()).theme).toBe('outline');
  await expect(page.getByRole('button', BOTON)).toHaveCount(1);
});

test('al estrechar la ventana el boton se vuelve a pedir y nada desborda', async ({ page }) => {
  await montarApi(page);
  await page.goto('/register');
  // sin recargar, como al girar el movil
  for (const ancho of [1280, 390, 320]) {
    await page.setViewportSize({ width: ancho, height: 800 });
    const caja = page.locator('.au-google__boton');
    await expect.poll(async () => {
      const disponible = await caja.evaluate((el) => el.clientWidth);
      const pedido = await page.evaluate(() => window.__botonGoogle?.width);
      return pedido === Math.min(400, Math.max(200, disponible));
    }).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  }
});

test('el descifrado del cambio de idioma no toca el boton de Google', async ({ page }) => {
  await montarApi(page);
  // boton cuyo texto cambia con el idioma, como el real
  const guion = GOOGLE_FALSO.replace("'Continue with Google'", "estilo.locale === 'es' ? 'Continuar con Google' : 'Continue with Google'");
  await page.route('https://accounts.google.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'text/javascript', body: guion }));
  await page.goto('/login');
  await expect(page.getByRole('button', BOTON)).toBeVisible();

  // anota si algun jeroglifico llega a escribirse dentro y fuera del boton
  await page.evaluate(() => {
    window.__glifos = { boton: false, resto: false };
    new MutationObserver(() => {
      const hay = (texto) => /[\ue000-\ue01b]/.test(texto);
      const boton = document.querySelector('.au-google__boton').textContent;
      if (hay(boton)) window.__glifos.boton = true;
      else if (hay(document.body.textContent)) window.__glifos.resto = true;
    }).observe(document.body, { subtree: true, childList: true, characterData: true });
  });
  await page.getByRole('button', { name: /Switch language to Español/ }).click();

  await expect(page.locator('.au-google__boton')).toHaveText('Continuar con Google');
  await expect.poll(() => page.evaluate(() => window.__glifos.resto)).toBe(true);
  expect(await page.evaluate(() => window.__glifos.boton)).toBe(false);
});

test('en español el boton se pide en español', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('gr-idioma', 'es'));
  await montarApi(page);
  await page.goto('/login');

  await expect.poll(() => page.evaluate(() => window.__botonGoogle?.locale)).toBe('es');
});

test('si el script de Google no carga se puede seguir entrando con correo', async ({ page }) => {
  await montarApi(page);
  await page.route('https://accounts.google.com/**', (route) => route.abort('failed'));
  await page.goto('/login');

  await expect(page.locator('.au-alert')).toHaveText("The Google button couldn't load. Use your email and password.");
  await expect(page.locator('#email')).toBeEditable();
});

test('una cuenta sin contraseña no ofrece cambiarla', async ({ page }) => {
  const usuario = { ...USUARIO, last_name: '', has_password: false, gallery_public: true };
  const llamadas = await montarApi(page, {
    ...await conSesion(page, usuario),
    'GET /favorite/listFav': { favorites: [] },
    'GET /comment/user': { comments: [], user: usuario },
    'PUT /settings/options': { message: 'ok', user: { ...usuario, name: 'Adela' } },
  });
  await page.goto('/profile');
  await page.getByRole('button', { name: 'Account settings' }).click();

  await expect(page.locator('#pf-edit-btn')).toBeVisible();
  await expect(page.locator('#pf-pwd-btn')).toHaveCount(0);

  // sin apellidos puede guardar el resto
  await page.locator('#pf-edit-btn').click();
  await page.getByLabel('First name').fill('Adela');
  await page.getByRole('button', { name: /save/i }).click();
  await expect.poll(() => llamadas.some((l) => l.ruta === '/settings/options')).toBe(true);
});
