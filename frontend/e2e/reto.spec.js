import { test, expect } from '@playwright/test';
import { montarApi, sinApertura, conSesion, con } from './apiFalsa.js';

// "Name the work": se gana, se pierde, se rinde y se recupera de un fallo de red

const RESPUESTA = { id: 99, name: 'Quiet Harbour', release_date: '2019-05-02', imge_url: null, metacritic: 84 };

const JUEGOS = [
  { id: 1, name: 'Lantern Coast', release_date: '2015-03-01', imge_url: null },
  { id: 2, name: 'Iron Orchard', release_date: '2017-08-11', imge_url: null },
  { id: 3, name: 'Paper Comet', release_date: '2020-01-20', imge_url: null },
  { id: 4, name: 'Glass Meridian', release_date: '2012-10-05', imge_url: null },
  { id: 5, name: 'Salt Archive', release_date: '2021-06-30', imge_url: null },
  { id: 6, name: 'Velvet Engine', release_date: '2018-02-14', imge_url: null },
  { id: 7, name: 'Hollow Signal', release_date: '2016-09-09', imge_url: null },
  RESPUESTA,
];

function reto() {
  return {
    date: '2026-12-20',
    number: 20,
    attempts: 6,
    focus: { x: 0.5, y: 0.5 },
    screenshots: ['https://media.rawg.io/media/screenshots/a.jpg', 'https://media.rawg.io/media/screenshots/b.jpg'],
    clues: { year: 2019, genres: ['Adventure'], platforms: 3, developers: ['Tide Works'] },
  };
}

function rutasDelReto(extra = {}) {
  return {
    'GET /content/adivina': reto(),
    'GET /content/filtered': ({ query }) => {
      const q = (query.search || '').toLowerCase();
      return { games: JUEGOS.filter((j) => j.name.toLowerCase().includes(q)), total: JUEGOS.length };
    },
    'GET /content/adivina/intento': ({ query }) => {
      if (query.rendirse === '1') return { correct: false, answer: RESPUESTA, feedback: null };
      if (Number(query.id) === RESPUESTA.id) return { correct: true, answer: RESPUESTA, feedback: null };
      const juego = JUEGOS.find((j) => j.id === Number(query.id));
      return {
        correct: false,
        answer: null,
        feedback: {
          name: juego.name,
          year: Number(juego.release_date.slice(0, 4)),
          target_year: 'later',
          shared_genres: [],
          same_studio: false,
          shared_platforms: 1,
        },
      };
    },
    ...extra,
  };
}

async function abrirReto(page, extra) {
  await sinApertura(page);
  const sesion = await conSesion(page);
  const llamadas = await montarApi(page, { ...sesion, ...rutasDelReto(extra) });
  await page.goto('/guess');
  await expect(page.getByRole('heading', { level: 1, name: 'Name the work' })).toBeVisible();
  return llamadas;
}

async function probar(page, nombre) {
  const campo = page.getByRole('combobox', { name: 'Your guess' });
  await campo.fill(nombre);
  const opcion = page.getByRole('option', { name: new RegExp(nombre) });
  await expect(opcion).toBeVisible();
  await opcion.click();
}

test('acertar a la primera abre el resumen de victoria', async ({ page }) => {
  await abrirReto(page);
  await probar(page, 'Quiet Harbour');

  const modal = page.getByRole('dialog');
  await expect(modal).toBeVisible();
  await expect(modal.getByText('Solved')).toBeVisible();
  await expect(modal.getByRole('heading', { name: 'Named at first sight.' })).toBeVisible();

  await modal.getByRole('button', { name: 'Close summary' }).click();
  await expect(modal).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Your record' })).toBeVisible();
});

test('seis fallos terminan la partida con el resumen de derrota', async ({ page }) => {
  await abrirReto(page);
  for (const nombre of ['Lantern Coast', 'Iron Orchard', 'Paper Comet', 'Glass Meridian', 'Salt Archive', 'Velvet Engine']) {
    await probar(page, nombre);
    await expect(page.getByRole('region', { name: 'Your guesses' })).toContainText(nombre);
  }

  const modal = page.getByRole('dialog');
  await expect(modal).toBeVisible();
  await expect(modal.getByText('Unsolved')).toBeVisible();
  await expect(modal.getByRole('heading', { name: 'Not this time.' })).toBeVisible();
  await expect(modal).toContainText('Quiet Harbour');
});

test('un juego ya probado no vuelve a salir en el buscador', async ({ page }) => {
  await abrirReto(page);
  await probar(page, 'Lantern Coast');
  await expect(page.getByRole('region', { name: 'Your guesses' })).toContainText('Lantern Coast');

  // "an" coincide con Lantern Coast y Glass Meridian: solo debe salir el segundo
  await page.getByRole('combobox', { name: 'Your guess' }).fill('an');
  await expect(page.getByRole('option', { name: /Glass Meridian/ })).toBeVisible();
  await expect(page.getByRole('option', { name: /Lantern Coast/ })).toHaveCount(0);
});

test('rendirse marca la partida como abandonada y se conserva al recargar', async ({ page }) => {
  await abrirReto(page);
  await page.getByRole('button', { name: 'Give up' }).click();

  const modal = page.getByRole('dialog');
  await expect(modal.getByText('Given up')).toBeVisible();
  await modal.getByRole('button', { name: 'Close summary' }).click();

  await page.reload();
  await expect(page.getByText('It was Quiet Harbour.')).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Your guess' })).toHaveCount(0);
  // al volver no se repite la animacion ni se abre el resumen
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('si falla la red al revelar la respuesta se puede reintentar', async ({ page }) => {
  let caida = true;
  await abrirReto(page, {
    'GET /content/adivina/intento': ({ query }) => {
      if (query.rendirse === '1') return caida ? 'abortar' : { correct: false, answer: RESPUESTA, feedback: null };
      return con(500, { message: 'no deberia probarse' });
    },
  });

  await page.getByRole('button', { name: 'Give up' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'could not be revealed' })).toBeVisible();

  caida = false;
  await page.getByRole('button', { name: 'Give up' }).click();
  await expect(page.getByRole('dialog').getByText('Given up')).toBeVisible();
});
