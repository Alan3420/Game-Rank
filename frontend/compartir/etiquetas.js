// Vista previa de los enlaces: las etiquetas Open Graph de cada pagina.
// Los bots de WhatsApp, X, LinkedIn o Discord no ejecutan JavaScript, asi que
// el <head> tiene que salir ya escrito de Cloudflare (ver functions/).
// Aqui solo hay funciones puras, para probarlas sin Cloudflare.

export const API_POR_DEFECTO = 'https://game-rank-api-931293666046.europe-west4.run.app';

// Solo los bots pasan por la API: una persona recibe el HTML estatico sin
// esperar a que Cloud Run despierte
const BOTS = /bot\b|crawler|spider|facebookexternalhit|facebookcatalog|whatsapp|slurp|skypeuripreview|microsoftpreview|embedly|iframely|vkshare|kakaotalk-scrap|cardyb|mastodon|pleroma|misskey|snap url preview|google-pagerenderer/i;

export function esBot(agente) {
  return BOTS.test(agente || '');
}

const NUMERO = /^[1-9]\d{0,8}$/;
const APODO = /^\w{3,30}$/;
const AUTORES = { studio: 'developer', publisher: 'publisher', creator: 'creator' };

// Paginas sin datos propios: texto fijo y la imagen general
const FIJAS = {
  '/guess': {
    title: 'Name the work, the daily Game Rank puzzle',
    description: 'One detail from a well-known game, six guesses. A new one every day.',
  },
  '/compare': {
    title: 'Compare two games side by side',
    description: 'Scores, length, platforms and player reviews of any two games, on the same wall.',
  },
  '/tendencias': {
    title: 'What Game Rank players are playing',
    description: 'The most collected, best rated and most reviewed games in the community.',
  },
  '/content/overview': {
    title: 'The Game Rank catalog',
    description: 'Search and filter every game by genre, platform, year and score.',
  },
};

// '/game/3498' -> { api: '/share/game/3498', imagen: '/share/game/3498.jpg' }
export function destinoDe(url) {
  const ruta = url.pathname.replace(/\/+$/, '') || '/';

  const partes = ruta.split('/').slice(1);
  if (partes.length === 2) {
    const numero = NUMERO.test(partes[1]);
    if (numero && partes[0] === 'game') return conTrozo('game/' + partes[1]);
    if (numero && Object.hasOwn(AUTORES, partes[0])) return conTrozo('autor/' + AUTORES[partes[0]] + '/' + partes[1]);
    if (partes[0] === 'u' && APODO.test(partes[1])) return conTrozo('player/' + partes[1]);
  }

  const a = url.searchParams.get('a');
  const b = url.searchParams.get('b');
  if (ruta === '/compare' && NUMERO.test(a) && NUMERO.test(b) && a !== b) {
    return { ...conTrozo('compare/' + a + '/' + b), fija: FIJAS['/compare'] };
  }

  return Object.hasOwn(FIJAS, ruta) ? { fija: FIJAS[ruta] } : null;
}

function conTrozo(trozo) {
  return { api: '/share/' + trozo, imagen: '/share/' + trozo + '.jpg' };
}

// '/share/game/3498.jpg' -> '/share/game/3498/card.jpg'; null si no es una
// lamina conocida, para no hacer de proxy de cualquier ruta de la API
export function laminaDe(ruta) {
  const valida = /^\/share\/(game\/[1-9]\d{0,8}|compare\/[1-9]\d{0,8}\/[1-9]\d{0,8}|player\/\w{3,30}|autor\/(developer|publisher|creator)\/[1-9]\d{0,8})\.jpg$/.exec(ruta);
  return valida ? '/share/' + valida[1] + '/card.jpg' : null;
}

function escapar(texto) {
  return String(texto)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// Cambia el content de las etiquetas que ya trae index.html
export function ponerEtiquetas(html, { url, title, description, imagen, alt }) {
  const valores = {
    description,
    'og:url': url,
    'og:title': title,
    'og:description': description,
    'twitter:title': title,
    'twitter:description': description,
  };
  if (imagen) {
    Object.assign(valores, {
      'og:image': imagen,
      'og:image:type': 'image/jpeg',
      'og:image:width': '1200',
      'og:image:height': '630',
      'og:image:alt': alt,
      'twitter:image': imagen,
    });
  }

  // la funcion de reemplazo evita que un "$&" en un nombre se interprete
  let salida = html.replace(/<title>[^<]*<\/title>/, () => '<title>Game Rank - ' + escapar(title) + '</title>');
  for (const [nombre, valor] of Object.entries(valores)) {
    const etiqueta = new RegExp('(<meta (?:name|property)="' + nombre + '" content=")[^"]*(")');
    salida = salida.replace(etiqueta, (_, antes, despues) => antes + escapar(valor) + despues);
  }
  return salida;
}
