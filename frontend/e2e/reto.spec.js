import { test, expect } from '@playwright/test';
import { montarApi, sinApertura, conSesion, con } from './apiFalsa.js';

// "Name the work": se gana, se pierde, se rinde, se recupera de un fallo de
// red y la partida viene del servidor (vale en cualquier dispositivo)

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

// Imita al backend: guarda la partida y la valida como lo hace jugar_reto
function servidorDelReto({ partida, hoy } = {}) {
  const estado = partida || { guesses: [], status: 'playing', gave_up: false };
  const stats = () => {
    const terminada = estado.status !== 'playing';
    const ganada = estado.status === 'won';
    const reparto = [0, 0, 0, 0, 0, 0];
    if (ganada) reparto[estado.guesses.length - 1] = 1;
    return {
      played: terminada ? 1 : 0,
      won: ganada ? 1 : 0,
      streak: ganada ? 1 : 0,
      best_streak: ganada ? 1 : 0,
      distribution: reparto,
      today: hoy || { players: 0, solved: 0 },
    };
  };
  const play = () => ({ ...estado, answer: estado.status === 'playing' ? null : RESPUESTA });
  const respuesta = (extra) => ({ correct: estado.status === 'won', answer: null, feedback: null, ...extra, play: play(), stats: stats() });

  return {
    estado,
    'GET /content/adivina': () => ({
      date: '2026-12-20',
      number: 20,
      attempts: 6,
      focus: { x: 0.5, y: 0.5 },
      screenshots: ['https://media.rawg.io/media/screenshots/a.jpg', 'https://media.rawg.io/media/screenshots/b.jpg'],
      clues: { year: 2019, genres: ['Adventure'], platforms: 3, developers: ['Tide Works'] },
      play: play(),
      stats: stats(),
    }),
    'GET /content/filtered': ({ query }) => {
      const q = (query.search || '').toLowerCase();
      return { games: JUEGOS.filter((j) => j.name.toLowerCase().includes(q)), total: JUEGOS.length };
    },
    'GET /content/adivina/intento': ({ query }) => {
      if (query.rendirse === '1') {
        if (estado.status === 'playing') {
          estado.status = 'lost';
          estado.gave_up = query.abandono === '1';
        }
        return respuesta({ answer: RESPUESTA });
      }
      if (estado.status !== 'playing') return con(409, { message: 'La partida de hoy ya ha terminado' });
      const id = Number(query.id);
      if (estado.guesses.some((g) => g.id === id)) return con(409, { message: 'Ese juego ya se ha probado' });

      let extra = {};
      if (query.pase === '1') {
        estado.guesses.push({ id: null, name: null, correct: false, pass: true, feedback: null });
      } else if (id === RESPUESTA.id) {
        estado.guesses.push({ id, name: RESPUESTA.name, correct: true, pass: false, feedback: null });
        estado.status = 'won';
        extra = { correct: true, answer: RESPUESTA };
      } else {
        const juego = JUEGOS.find((j) => j.id === id);
        const pista = {
          name: juego.name,
          year: Number(juego.release_date.slice(0, 4)),
          target_year: 'later',
          shared_genres: [],
          same_studio: false,
          shared_platforms: 1,
        };
        estado.guesses.push({ id, name: juego.name, correct: false, pass: false, feedback: pista });
        extra = { feedback: pista };
      }
      if (estado.status === 'playing' && estado.guesses.length >= 6) {
        estado.status = 'lost';
        extra.answer = RESPUESTA;
      }
      return respuesta(extra);
    },
  };
}

async function abrirReto(page, { servidor = servidorDelReto(), extra = {} } = {}) {
  await sinApertura(page);
  const sesion = await conSesion(page);
  const { estado, ...rutas } = servidor;
  const llamadas = await montarApi(page, { ...sesion, ...rutas, ...extra });
  await page.goto('/guess');
  await expect(page.getByRole('heading', { level: 1, name: 'Name the work' })).toBeVisible();
  return { llamadas, estado };
}

async function probar(page, nombre) {
  const campo = page.getByRole('combobox', { name: 'Your guess' });
  await campo.fill(nombre);
  const opcion = page.getByRole('option', { name: new RegExp(nombre) });
  await expect(opcion).toBeVisible();
  await opcion.click();
}

const intentos = (page) => page.getByRole('region', { name: 'Your guesses' });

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
  const { llamadas } = await abrirReto(page);
  for (const nombre of ['Lantern Coast', 'Iron Orchard', 'Paper Comet', 'Glass Meridian', 'Salt Archive', 'Velvet Engine']) {
    await probar(page, nombre);
    await expect(intentos(page)).toContainText(nombre);
  }

  const modal = page.getByRole('dialog');
  await expect(modal).toBeVisible();
  await expect(modal.getByText('Unsolved')).toBeVisible();
  await expect(modal.getByRole('heading', { name: 'Not this time.' })).toBeVisible();
  await expect(modal).toContainText('Quiet Harbour');
  // el sexto fallo ya trae la respuesta: no hace falta pedirla aparte
  expect(llamadas.some((l) => l.query.rendirse === '1')).toBe(false);
});

test('pasar gasta un intento en el servidor y abre una pista', async ({ page }) => {
  const { estado } = await abrirReto(page);
  await page.getByRole('button', { name: 'Pass and see a clue' }).click();
  await expect(page.getByRole('list', { name: 'Guess 2 of 6' })).toBeVisible();
  expect(estado.guesses).toHaveLength(1);
  expect(estado.guesses[0].pass).toBe(true);
});

test('un juego ya probado no vuelve a salir en el buscador', async ({ page }) => {
  await abrirReto(page);
  await probar(page, 'Lantern Coast');
  await expect(intentos(page)).toContainText('Lantern Coast');

  // "an" coincide con Lantern Coast y Glass Meridian: solo debe salir el segundo
  await page.getByRole('combobox', { name: 'Your guess' }).fill('an');
  await expect(page.getByRole('option', { name: /Glass Meridian/ })).toBeVisible();
  await expect(page.getByRole('option', { name: /Lantern Coast/ })).toHaveCount(0);
});

test('rendirse marca la partida como abandonada y se conserva al recargar', async ({ page }) => {
  const { estado } = await abrirReto(page);
  await page.getByRole('button', { name: 'Give up' }).click();

  const modal = page.getByRole('dialog');
  await expect(modal.getByText('Given up')).toBeVisible();
  expect(estado.gave_up).toBe(true);
  await modal.getByRole('button', { name: 'Close summary' }).click();

  await page.reload();
  await expect(page.getByText('It was Quiet Harbour.')).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Your guess' })).toHaveCount(0);
  // al volver no se repite la animacion ni se abre el resumen
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('la partida empezada en otro dispositivo continua donde se dejo', async ({ page }) => {
  const servidor = servidorDelReto({
    partida: {
      guesses: [
        { id: 1, name: 'Lantern Coast', correct: false, pass: false, feedback: { name: 'Lantern Coast', year: 2015, target_year: 'later', shared_genres: [], same_studio: false, shared_platforms: 1 } },
        { id: null, name: null, correct: false, pass: true, feedback: null },
      ],
      status: 'playing',
      gave_up: false,
    },
  });
  await abrirReto(page, { servidor });
  await expect(intentos(page)).toContainText('Lantern Coast');
  await expect(page.getByRole('list', { name: 'Guess 3 of 6' })).toBeVisible();
});

test('una jugada rechazada por el servidor recoge el estado real', async ({ page }) => {
  const servidor = servidorDelReto();
  await abrirReto(page, { servidor });
  // mientras tanto, la partida se gana en otro dispositivo
  servidor.estado.guesses.push({ id: 99, name: 'Quiet Harbour', correct: true, pass: false, feedback: null });
  servidor.estado.status = 'won';

  await probar(page, 'Lantern Coast');
  await expect(page.getByRole('alert').filter({ hasText: 'not counted' })).toHaveCount(0);
  await expect(page.locator('.nw-result__line')).toHaveText('Named at first sight.');
  await expect(page.getByRole('combobox', { name: 'Your guess' })).toHaveCount(0);
});

test('al terminar se ven las cifras de hoy de todos los jugadores', async ({ page }) => {
  await abrirReto(page, { servidor: servidorDelReto({ hoy: { players: 40, solved: 26 } }) });
  await probar(page, 'Quiet Harbour');
  await page.getByRole('dialog').getByRole('button', { name: 'Close summary' }).click();
  await expect(page.getByText('Today on Game Rank:')).toContainText('40 players, 65% named it');
});

test('si falla la red al revelar la respuesta se puede reintentar', async ({ page }) => {
  const servidor = servidorDelReto();
  let caida = true;
  const original = servidor['GET /content/adivina/intento'];
  await abrirReto(page, {
    servidor,
    extra: {
      'GET /content/adivina/intento': (peticion) => (caida && peticion.query.rendirse === '1' ? 'abortar' : original(peticion)),
    },
  });

  await page.getByRole('button', { name: 'Give up' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'could not be revealed' })).toBeVisible();

  caida = false;
  await page.getByRole('button', { name: 'Give up' }).click();
  await expect(page.getByRole('dialog').getByText('Given up')).toBeVisible();
});
