import { test, expect } from '@playwright/test';
import { montarApi, sinApertura, conSesion, con, USUARIO } from './apiFalsa.js';

// Borrar la cuenta desde los ajustes del perfil

async function abrirBorrado(page, respuesta) {
  const sesion = await conSesion(page, { ...USUARIO, gallery_public: true });
  const llamadas = await montarApi(page, {
    ...sesion,
    'GET /favorite/listFav': { favorites: [] },
    'GET /comment/user': { comments: [], user: USUARIO },
    'DELETE /settings/account': respuesta,
  });
  await page.goto('/profile');
  await page.getByRole('button', { name: 'Account settings' }).click();
  await page.getByRole('button', { name: 'Delete account' }).click();
  await expect(page.getByRole('dialog', { name: 'Delete account' })).toBeVisible();
  return () => llamadas.filter((l) => l.metodo === 'DELETE').length;
}

test.beforeEach(({ page }) => sinApertura(page));

test('borrar la cuenta exige escribir DELETE y cierra la sesion', async ({ page }) => {
  const borrados = await abrirBorrado(page, { message: 'ok' });
  const campo = page.getByLabel('Type DELETE to confirm');
  const boton = page.getByRole('button', { name: 'Delete account' });
  await expect(campo).toBeFocused();
  await campo.fill('delete');
  await expect(boton).toBeDisabled();
  await campo.press('Enter');
  expect(borrados()).toBe(0);

  await campo.fill('DELETE');
  await boton.click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByText('Your account has been permanently deleted.', { exact: true })).toBeVisible();
  expect(borrados()).toBe(1);
  expect(await page.evaluate(() => localStorage.getItem('token'))).toBeNull();
});

test('echarse atras vuelve a los ajustes sin borrar nada', async ({ page }) => {
  const borrados = await abrirBorrado(page, { message: 'ok' });
  await page.getByLabel('Type DELETE to confirm').fill('DELETE');
  await page.getByRole('button', { name: 'Keep my account' }).click();
  await expect(page.getByRole('button', { name: 'Delete account' })).toBeFocused();
  await page.getByRole('button', { name: 'Delete account' }).click();
  await expect(page.getByLabel('Type DELETE to confirm')).toHaveValue('');
  expect(borrados()).toBe(0);
});

test('si el borrado falla, la cuenta y la sesion siguen', async ({ page }) => {
  await abrirBorrado(page, con(500, { message: 'Error' }));
  await page.getByLabel('Type DELETE to confirm').fill('DELETE');
  await page.getByRole('button', { name: 'Delete account' }).click();
  await expect(page.getByText("Account wasn't deleted.")).toBeVisible();
  await expect(page).toHaveURL(/\/profile$/);
  expect(await page.evaluate(() => localStorage.getItem('token'))).not.toBeNull();
});

test('el menu de la cabecera ya no ofrece borrar la cuenta', async ({ page }) => {
  const sesion = await conSesion(page);
  await montarApi(page, sesion);
  await page.goto('/privacidad');
  await page.locator('.sh-user button').first().click();
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Delete account' })).toHaveCount(0);
});
