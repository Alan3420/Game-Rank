import { test, expect } from '@playwright/test';
import { montarApi, sinApertura, con, USUARIO, TOKEN } from './apiFalsa.js';

// Registro, cuenta creada, inicio de sesion y rutas protegidas

test.beforeEach(async ({ page }) => {
  await sinApertura(page);
});

async function rellenarRegistro(page, email) {
  await page.locator('#name').fill('Ada');
  await page.locator('#last_name').fill('Lovelace');
  await page.locator('#nickname').fill('ada');
  await page.locator('#email').fill(email);
  await page.locator('#password').fill('analytical1');
  await page.locator('#confirmPassword').fill('analytical1');
  await page.locator('#terms').check();
}

test('registrarse muestra "Account created" y lleva al login con el email escrito', async ({ page }) => {
  const llamadas = await montarApi(page, {
    'POST /user/register': con(201, { message: 'Usuario registrado exitosamente', user: USUARIO }),
  });
  await page.goto('/register');
  await rellenarRegistro(page, 'ada@gmail.com');
  await page.getByRole('button', { name: 'Open your gallery' }).last().click();

  await expect(page.getByText('Account created')).toBeVisible();
  const registro = llamadas.find((l) => l.ruta === '/user/register');
  expect(registro.cuerpo).toMatchObject({ name: 'Ada', last_name: 'Lovelace', nickname: 'ada', email: 'ada@gmail.com' });

  await page.getByRole('button', { name: 'Continue to sign in' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.locator('#email')).toHaveValue('ada@gmail.com');
  await expect(page.locator('#passwd')).toBeFocused();
});

test('el registro no se envia sin aceptar los terminos', async ({ page }) => {
  const llamadas = await montarApi(page);
  await page.goto('/register');
  await rellenarRegistro(page, 'ada@gmail.com');
  await page.locator('#terms').uncheck();
  await page.getByRole('button', { name: 'Open your gallery' }).last().click();

  await expect(page.locator('#terms-hint')).toHaveText('Accept the Terms and Conditions to continue.');
  expect(llamadas.some((l) => l.ruta === '/user/register')).toBe(false);
});

test('un email o nickname repetido muestra el error', async ({ page }) => {
  await montarApi(page, {
    'POST /user/register': con(409, { message: 'El email ya esta registrado' }),
  });
  await page.goto('/register');
  await rellenarRegistro(page, 'ada@gmail.com');
  await page.getByRole('button', { name: 'Open your gallery' }).last().click();

  await expect(page.locator('.au-alert')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Account created')).toHaveCount(0);
});

test('una contraseña incorrecta se rechaza y devuelve el foco a la contraseña', async ({ page }) => {
  await montarApi(page, {
    'POST /user/login': con(401, { message: 'Correo electronico o contraseña incorrectos' }),
  });
  await page.goto('/login');
  await page.locator('#email').fill('ada@gmail.com');
  await page.locator('#passwd').fill('equivocada1');
  await page.locator('#passwd').press('Enter');

  await expect(page.locator('.au-alert')).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('#passwd')).toBeFocused();
  await expect(page).toHaveURL(/\/login$/);
  expect(await page.evaluate(() => localStorage.getItem('token'))).toBeNull();
});

test('iniciar sesion guarda el token y vuelve a la pagina pedida', async ({ page }) => {
  const llamadas = await montarApi(page, {
    'POST /user/login': { message: 'Login exitoso', user: USUARIO, token: TOKEN },
    'GET /user/me': { user: USUARIO },
  });

  // una ruta protegida manda al login recordando el destino
  await page.goto('/compare');
  await expect(page).toHaveURL(/\/login\?redirect=(%2F|\/)compare$/);

  await page.locator('#email').fill('ada@gmail.com');
  await page.locator('#passwd').fill('analytical1');
  await page.locator('#passwd').press('Enter');

  // por la ruta, no por el final de la URL: /login?redirect=/compare tambien acaba en /compare
  await expect(page).toHaveURL((url) => url.pathname === '/compare', { timeout: 20_000 });
  expect(await page.evaluate(() => localStorage.getItem('token'))).toBe(TOKEN);
  const login = llamadas.find((l) => l.ruta === '/user/login');
  expect(login.cuerpo).toEqual({ email: 'ada@gmail.com', password: 'analytical1' });
});
