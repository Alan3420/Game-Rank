import { API_POR_DEFECTO, destinoDe, esBot, laminaDe, ponerEtiquetas } from './etiquetas.js';

// Los bots esperan pocos segundos: si la API no llega a tiempo reciben el
// HTML de siempre, con la vista previa general
const ESPERA_TEXTO = 5000;
const ESPERA_LAMINA = 12000;

// las mismas que public/_headers, que no alcanza a las paginas con funcion
function protegida(respuesta) {
  const copia = new Response(respuesta.body, respuesta);
  copia.headers.set('X-Frame-Options', 'DENY');
  copia.headers.set('Content-Security-Policy', "frame-ancestors 'none'; object-src 'none'; base-uri 'self'");
  copia.headers.set('X-Content-Type-Options', 'nosniff');
  copia.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  return copia;
}

function pedir(contexto, ruta, espera) {
  const api = contexto.env.API_URL || API_POR_DEFECTO;
  // con el secreto, la API limita a cada visitante y no a Cloudflare entero
  const headers = {};
  const ip = contexto.request.headers.get('CF-Connecting-IP');
  if (contexto.env.PASARELA_SECRETO && ip) {
    headers['X-Pasarela'] = contexto.env.PASARELA_SECRETO;
    headers['X-Visitante'] = ip;
  }
  return fetch(api + ruta, {
    headers,
    signal: AbortSignal.timeout(espera),
    // la API marca con Cache-Control cuanto se puede guardar
    cf: { cacheEverything: true },
  });
}

async function previaDe(contexto, destino, origen) {
  if (destino.api) {
    try {
      // el bot pide la imagen justo despues: se dibuja mientras lee el HTML
      contexto.waitUntil(pedir(contexto, laminaDe(destino.imagen), ESPERA_LAMINA).then((r) => r.arrayBuffer()).catch(() => {}));
      const respuesta = await pedir(contexto, destino.api, ESPERA_TEXTO);
      if (respuesta.ok) return { ...(await respuesta.json()), imagen: origen + destino.imagen };
    } catch (e) { /* sin API queda la vista previa general */ }
  }
  return destino.fija || null;
}

export async function pagina(contexto) {
  const { request, next } = contexto;
  const url = new URL(request.url);
  const destino = destinoDe(url);
  if (request.method !== 'GET' || !destino || !esBot(request.headers.get('User-Agent'))) return protegida(await next());

  // en paralelo, y sin condicionales: un 304 dejaria al bot sin HTML
  const [estatica, previa] = await Promise.all([
    contexto.env.ASSETS.fetch(new URL('/', url)),
    previaDe(contexto, destino, url.origin),
  ]);
  if (!previa) return protegida(estatica);

  const canonica = url.origin + url.pathname + (destino.imagen && url.pathname.startsWith('/compare') ? '?a=' + url.searchParams.get('a') + '&b=' + url.searchParams.get('b') : '');
  const cabeceras = new Headers(estatica.headers);
  cabeceras.delete('ETag');
  cabeceras.delete('Content-Length');
  cabeceras.set('Cache-Control', 'no-store');
  return protegida(new Response(ponerEtiquetas(await estatica.text(), { ...previa, url: canonica }), { headers: cabeceras }));
}

export async function lamina(contexto) {
  const url = new URL(contexto.request.url);
  const ruta = laminaDe(url.pathname);
  if (ruta) {
    try {
      const respuesta = await pedir(contexto, ruta, ESPERA_LAMINA);
      if (respuesta.ok) {
        return new Response(respuesta.body, {
          headers: {
            'Content-Type': 'image/jpeg',
            'Cache-Control': respuesta.headers.get('Cache-Control') || 'public, max-age=60',
            'X-Content-Type-Options': 'nosniff',
          },
        });
      }
    } catch (e) { /* cae a la imagen general */ }
  }
  const general = await contexto.env.ASSETS.fetch(new URL('/og-image.png', url));
  return new Response(general.body, { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' } });
}
