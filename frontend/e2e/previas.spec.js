import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { destinoDe, esBot, laminaDe } from '../compartir/etiquetas.js';
import { lamina, pagina } from '../compartir/servir.js';

// Las funciones de Cloudflare Pages que escriben las vistas previas, sin
// Cloudflare: se llaman con un contexto simulado y el index.html de verdad
const HTML = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const WEB = 'https://game-rank-2h1.pages.dev';
const BOT = 'WhatsApp/2.23.20.0';
const NAVEGADOR = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';

test.describe.configure({ mode: 'serial' });
test.skip(({ isMobile }) => isMobile, 'No depende del tamaño de pantalla');

const fetchReal = globalThis.fetch;
test.afterEach(() => { globalThis.fetch = fetchReal; });

function visitar(funcion, ruta, agente, api) {
  const pedidas = [];
  globalThis.fetch = async (url) => {
    const camino = new URL(url).pathname;
    pedidas.push(camino);
    return api(camino);
  };
  const contexto = {
    request: new Request(WEB + ruta, { headers: { 'User-Agent': agente } }),
    env: {
      ASSETS: { fetch: async (url) => new Response(url.pathname === '/' ? HTML : 'imagen general', { headers: { ETag: 'x' } }) },
    },
    next: async () => new Response('sin tocar'),
    waitUntil: () => {},
  };
  return funcion(contexto).then(async (r) => ({ texto: await r.text(), cabeceras: r.headers, pedidas }));
}

const contenido = (html, nombre) => new RegExp('<meta (?:name|property)="' + nombre + '" content="([^"]*)"').exec(html)?.[1];

test('distingue bots de personas', () => {
  for (const bot of [BOT, 'facebookexternalhit/1.1', 'Twitterbot/1.0', 'LinkedInBot/1.0', 'Slackbot-LinkExpanding 1.0',
    'Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)', 'TelegramBot (like TwitterBot)']) {
    expect(esBot(bot), bot).toBe(true);
  }
  for (const persona of [NAVEGADOR, '', null, NAVEGADOR + ' [LinkedInApp]/9.1']) expect(esBot(persona)).toBe(false);
});

test('sabe qué páginas tienen vista previa propia', () => {
  const de = (ruta) => destinoDe(new URL(WEB + ruta));
  expect(de('/game/3498').api).toBe('/share/game/3498');
  expect(de('/game/3498/').api).toBe('/share/game/3498');
  expect(de('/studio/10').api).toBe('/share/autor/developer/10');
  expect(de('/compare?a=1&b=2').api).toBe('/share/compare/1/2');
  expect(de('/compare?a=1&b=1').api).toBeUndefined();
  expect(de('/compare?a=1').fija.title).toBeTruthy();
  expect(de('/u/nerea_etx').api).toBe('/share/player/nerea_etx');
  expect(de('/guess').fija.title).toBeTruthy();
  for (const ruta of ['/', '/game/abc', '/game/0', '/game/1/2', '/constructor/1', '/admin/users', '/u/ab', '/u/a-b-c', '/u/nerea_etx/x']) expect(de(ruta), ruta).toBeNull();
});

test('solo hace de puente hacia las láminas', () => {
  expect(laminaDe('/share/game/3498.jpg')).toBe('/share/game/3498/card.jpg');
  expect(laminaDe('/share/autor/creator/5.jpg')).toBe('/share/autor/creator/5/card.jpg');
  expect(laminaDe('/share/player/nerea_etx.jpg')).toBe('/share/player/nerea_etx/card.jpg');
  for (const ruta of ['/share/player/a-b.jpg', '/share/user/me.jpg', '/share/game/../user/1.jpg', '/share/game/1', '/share/game/1.jpg/x']) expect(laminaDe(ruta)).toBeNull();
});

test('un bot recibe el juego en el head y una persona el HTML estático', async () => {
  const api = async () => Response.json({ title: 'Ratchet & "Clank" $& <b>', description: 'Action, 2016.', alt: 'Key art' });
  const bot = await visitar(pagina, '/game/3498?utm_source=x', BOT, api);
  expect(contenido(bot.texto, 'og:title')).toBe('Ratchet &amp; &quot;Clank&quot; $&amp; &lt;b&gt;');
  expect(contenido(bot.texto, 'twitter:title')).toBe(contenido(bot.texto, 'og:title'));
  for (const nombre of ['description', 'og:description', 'twitter:description']) expect(contenido(bot.texto, nombre)).toBe('Action, 2016.');
  for (const nombre of ['og:image', 'twitter:image']) expect(contenido(bot.texto, nombre)).toBe(WEB + '/share/game/3498.jpg');
  expect(contenido(bot.texto, 'og:image:type')).toBe('image/jpeg');
  expect(contenido(bot.texto, 'og:image:height')).toBe('630');
  expect(contenido(bot.texto, 'og:image:alt')).toBe('Key art');
  expect(contenido(bot.texto, 'og:url')).toBe(WEB + '/game/3498');
  expect(bot.texto).toContain('<title>Game Rank - Ratchet &amp;');
  expect(bot.texto).toContain('<div id="app"></div>');

  const persona = await visitar(pagina, '/game/3498', NAVEGADOR, api);
  expect(persona.texto).toBe('sin tocar');
  expect(persona.pedidas).toEqual([]);
});

test('sin API queda la vista previa general', async () => {
  const caida = async () => { throw new Error('sin red'); };
  expect((await visitar(pagina, '/game/3498', BOT, caida)).texto).toBe(HTML);
  expect((await visitar(pagina, '/game/3498', BOT, async () => new Response('', { status: 404 }))).texto).toBe(HTML);

  // el comparador tiene ademas un texto propio de reserva
  const comparador = await visitar(pagina, '/compare?a=1&b=2', BOT, caida);
  expect(contenido(comparador.texto, 'og:title')).toBe('Compare two games side by side');
  expect(contenido(comparador.texto, 'og:image')).toBe(WEB + '/og-image.png');

  const general = await visitar(lamina, '/share/game/1.jpg', BOT, caida);
  expect(general.texto).toBe('imagen general');
  expect(general.cabeceras.get('Cache-Control')).toBe('no-store');
});

test('el reto diario se anuncia sin pedir nada a la API', async () => {
  const reto = await visitar(pagina, '/guess', BOT, async () => { throw new Error('no'); });
  expect(reto.pedidas).toEqual([]);
  expect(contenido(reto.texto, 'og:title')).toContain('Name the work');
});
