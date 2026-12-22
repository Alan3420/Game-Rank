// API simulada para los tests. Todo lo que el frontend pide a /__mock pasa por
// aqui: cada test da sus respuestas y lo que no simula devuelve 404, asi que
// ninguna peticion sale de la maquina. Las imagenes de RAWG y Steam se
// sustituyen por un pixel.

export const USUARIO = {
  id_user: 7,
  name: 'Ada',
  last_name: 'Lovelace',
  nickname: 'ada',
  email: 'ada@gmail.com',
  date_of_registration: '2026-01-02',
  role: 'user',
};

export const TOKEN = 'token-de-prueba';

const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64'
);

// respuesta con estado distinto de 200
export function con(status, json) {
  return { __respuesta: true, status, json };
}

// 'GET /content/overview/*' -> expresion regular; * vale por un tramo de ruta
function patron(clave) {
  const [metodo, ruta] = clave.split(' ');
  const cuerpo = ruta.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]+');
  return { metodo, re: new RegExp('^' + cuerpo + '/?$') };
}

function buscar(rutas, metodo, ruta) {
  for (const clave of Object.keys(rutas)) {
    const p = patron(clave);
    if (p.metodo === metodo && p.re.test(ruta)) return rutas[clave];
  }
  return undefined;
}

// ninguna prueba carga el script real de Google: el falso pinta un boton que
// entrega una credencial de prueba y anota como se pidio pintar
export const GOOGLE_FALSO = `
  window.google = { accounts: { id: {
    initialize(opciones) { window.__google = opciones; },
    renderButton(caja, estilo) {
      window.__botonGoogle = estilo;
      var boton = document.createElement('button');
      boton.type = 'button';
      boton.textContent = 'Continue with Google';
      boton.onclick = () => window.__google.callback({ credential: 'credencial-falsa' });
      caja.appendChild(boton);
    },
  } } };
`;

// Devuelve la lista de llamadas recibidas, para comprobar que se pidio algo
export async function montarApi(page, rutas = {}) {
  await page.route('https://accounts.google.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'text/javascript', body: GOOGLE_FALSO })
  );
  const llamadas = [];

  await page.route('**/__mock/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const ruta = url.pathname.replace(/^\/__mock/, '');
    const query = Object.fromEntries(url.searchParams);
    let cuerpo = null;
    try { cuerpo = req.postDataJSON(); } catch { cuerpo = null; }
    llamadas.push({ metodo: req.method(), ruta, query, cuerpo });

    const manejador = buscar(rutas, req.method(), ruta);
    if (manejador === undefined) {
      return route.fulfill({ status: 404, json: { message: 'Sin simular: ' + req.method() + ' ' + ruta } });
    }
    const r = typeof manejador === 'function' ? await manejador({ query, cuerpo, ruta }) : manejador;
    if (r === 'abortar') return route.abort('failed');
    if (r && r.__respuesta) return route.fulfill({ status: r.status, json: r.json });
    return route.fulfill({ status: 200, json: r });
  });

  await page.route(/media\.rawg\.io|akamaihd\.net|steamstatic\.com/, (route) =>
    route.fulfill({ status: 200, contentType: 'image/png', body: PIXEL })
  );

  return llamadas;
}

// Sin la apertura de la primera visita, que solo retrasa los tests
export async function sinApertura(page) {
  await page.addInitScript(() => {
    sessionStorage.setItem('gr-apertura', '1');
  });
}

// Sesion iniciada: token guardado y /user/me respondido
export async function conSesion(page, usuario = USUARIO) {
  await page.addInitScript((token) => {
    localStorage.setItem('token', token);
  }, TOKEN);
  return { 'GET /user/me': { user: usuario } };
}
