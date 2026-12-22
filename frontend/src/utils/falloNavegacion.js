// Si la vista a la que se va no llega a descargarse, el enlace no hacia nada.
// Con conexion y una version nueva publicada, los archivos que pide esta
// pestana ya no existen: se recarga en el destino. Si no, se avisa.
// Se recarga siempre la pagina entera: el navegador recuerda un import() que
// fallo y volver a pedirlo no sirve
import { notificaciones } from '../store/notificaciones.js';
import { t } from '../i18n/index.js';

// los textos de Chrome, Firefox, Safari y Vite cuando un trozo no carga
const ES_DESCARGA = /dynamically imported module|Importing a module script failed|Unable to preload CSS|MIME type/i;
const CLAVE = 'gr-recarga';
const MARGEN_MS = 30000;

let aviso = null;

// la portada publicada ahora, sin cache; null si no se llega al servidor
async function portada() {
  if (!navigator.onLine) return null;
  try {
    const r = await fetch('/', { cache: 'no-store', signal: AbortSignal.timeout(6000) });
    return r.ok ? await r.text() : null;
  } catch (error) {
    return null;
  }
}

// la portada ya no nombra el script con el que arranco esta pestana
function hayVersionNueva(html) {
  const actual = document.querySelector('script[type="module"][src]');
  return !!html && !!actual && !html.includes(actual.getAttribute('src'));
}

// una sola recarga automatica cada rato: nunca un bucle
function puedeRecargar() {
  try {
    if (Date.now() - Number(sessionStorage.getItem(CLAVE) || 0) < MARGEN_MS) return false;
    sessionStorage.setItem(CLAVE, String(Date.now()));
    return true;
  } catch (error) {
    return false;
  }
}

export function retirarAviso() {
  if (aviso !== null) notificaciones.remove(aviso);
  aviso = null;
}

function avisar(destino) {
  retirarAviso();
  aviso = notificaciones.error(t('varios.navegacion.texto'), {
    title: t('varios.navegacion.titulo'),
    duration: 0,
    accion: {
      texto: t('varios.navegacion.reintentar'),
      async hacer() {
        retirarAviso();
        // sin llegar al servidor, recargar dejaria la pagina de error del navegador
        if (await portada()) window.location.assign(destino);
        else avisar(destino);
      }
    }
  });
}

export async function falloNavegacion(error, destino) {
  if (!ES_DESCARGA.test(String(error && error.message))) return;
  if (hayVersionNueva(await portada()) && puedeRecargar()) window.location.assign(destino);
  else avisar(destino);
}
