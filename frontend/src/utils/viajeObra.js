// La caratula viaja: al abrir un juego, la portada pulsada crece desde su
// sitio hasta la entrada de la ficha, y al volver al catalogo regresa a su
// hueco. Lo hace la View Transitions API; sin ella, o con "reducir
// movimiento", la pagina cambia sin mas. Los estilos estan en styles/viaje.css.
import { nextTick } from 'vue';
import { leerCatalogo } from './recuerdoCatalogo.js';
import { pulsable } from './pulsar.js';

const FICHA = '/game/:id';
const CATALOGO = '/content/overview';

// id del juego -> enlaces a su ficha que hay ahora en pantalla
const enlaces = new Map();
// lo que la lista ya sabe del juego, para pintar la ficha sin esperar a RAWG
const avances = new Map();
let pulsado = null;
let vuelo = Promise.resolve();
let actual = null;

function apuntar(el, juego) {
  if (!juego || !juego.id) return;
  el._juego = juego;
  const id = String(juego.id);
  if (!enlaces.has(id)) enlaces.set(id, new Set());
  enlaces.get(id).add(el);
}

function borrar(el) {
  if (!el._juego) return;
  const id = String(el._juego.id);
  const grupo = enlaces.get(id);
  if (!grupo) return;
  grupo.delete(el);
  if (!grupo.size) enlaces.delete(id);
}

function recordar(el) {
  const juego = el._juego;
  if (!juego) return;
  const id = String(juego.id);
  const img = el.querySelector('img');
  const cargada = !!(img && juego.imge_url && img.complete && img.naturalWidth);
  avances.delete(id);
  avances.set(id, {
    id: juego.id,
    name: juego.name,
    imge_url: juego.imge_url,
    release_date: juego.release_date,
    previa: cargada ? img.currentSrc : null
  });
  if (avances.size > 40) avances.delete(avances.keys().next().value);
  pulsado = cargada ? { id, img } : null;
  // la imagen grande empieza a bajar ya
  if (juego.imge_url) new Image().src = juego.imge_url;
}

// v-obra="juego" en cada enlace a una ficha que lleva su portada
export const obra = {
  mounted(el, { value }) {
    apuntar(el, value);
    // en captura: el enlace navega en su propio click, y con la pagina ya
    // descargada llegaria antes que esto
    el.addEventListener('click', (e) => {
      if (!e.metaKey && !e.ctrlKey && !e.shiftKey) recordar(el);
    }, true);
    // al tacto, la obra cede un poco bajo el dedo
    el._suelta = pulsable(el);
  },
  updated(el, { value }) {
    if (value === el._juego) return;
    borrar(el);
    apuntar(el, value);
  },
  unmounted(el) {
    borrar(el);
    if (el._suelta) el._suelta();
  }
};

export function avanceDe(id) {
  return avances.get(String(id)) || null;
}

// la ficha completa espera a que la portada llegue: montarla a mitad del
// vuelo le quitaria cuadros
export function esperarVuelo() {
  return vuelo;
}

function seVe(el) {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
}

export function esRecorte(url) {
  return /\/media\/crop\/600\/400\//.test(url || '');
}

// Alto con el que se ve la foto completa dentro de su caja. El recorte de
// RAWG conserva el alto del original, asi que sirve para comparar los dos.
function medir(caja, img) {
  const c = caja.getBoundingClientRect();
  const i = img.getBoundingClientRect();
  const proporcion = esRecorte(img.currentSrc || img.src) ? 1.5
    : (img.naturalWidth ? img.naturalWidth / img.naturalHeight : 16 / 9);
  return { ancho: c.width, alto: c.height, foto: Math.max(i.width / proporcion, i.height) };
}

// zoom que necesita una foto para verse, en la caja de la otra, como la otra
function zoom(de, a) {
  const encaje = Math.max(a.ancho / de.ancho, a.alto / de.alto);
  return a.foto / (de.foto * encaje);
}

function entrada() {
  const caja = document.querySelector('[data-obra-llegada]');
  const img = caja && (caja.querySelector('[data-obra-previa]') || caja.querySelector('img'));
  return img ? { caja, img } : null;
}

function salidaDe(to, from) {
  const ruta = (r) => (r.matched.length ? r.matched[r.matched.length - 1].path : '');
  if (ruta(to) === FICHA) {
    if (!pulsado || pulsado.id !== String(to.params.id) || !pulsado.img.isConnected) return null;
    // viaja la imagen y no su marco: la sombra se queda en la pared, con el hueco
    return { caja: pulsado.img, img: pulsado.img, llegada: entrada };
  }
  if (ruta(from) === FICHA && ruta(to) === CATALOGO) {
    const id = String(from.params.id);
    const recuerdo = leerCatalogo(to.query);
    if (!recuerdo || !recuerdo.games.some((g) => String(g.id) === id)) return null;
    const desde = entrada();
    return desde && {
      ...desde,
      llegada() {
        for (const el of enlaces.get(id) || []) {
          const img = el.querySelector('img');
          if (img && seVe(img)) return { caja: img, img };
        }
        return null;
      }
    };
  }
  return null;
}

function puede() {
  return !!document.startViewTransition
    && document.visibilityState === 'visible'
    && !document.documentElement.classList.contains('tema-cambiando')
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function prepararViajes(router) {
  let alCambiar = null;
  let gestoNativo = false;

  // iOS ya anima su gesto de volver: dos animaciones a la vez sobran
  window.addEventListener('popstate', (e) => { gestoNativo = !!e.hasUAVisualTransition; });

  router.afterEach(() => {
    gestoNativo = false;
    pulsado = null;
    if (alCambiar) alCambiar();
    alCambiar = null;
  });

  router.beforeResolve((to, from) => {
    if (gestoNativo || !puede()) return;
    const salida = salidaDe(to, from);
    if (!salida || !seVe(salida.caja)) return;

    if (actual) actual.recoger();
    const raiz = document.documentElement;
    let nombrados = [];
    const nombrar = (el, nombre) => {
      if (!el) return;
      el.style.viewTransitionName = nombre;
      nombrados.push(el);
    };
    const soltar = () => {
      nombrados.forEach((el) => { el.style.viewTransitionName = ''; });
      nombrados = [];
    };
    // lo que en la ficha va encima de la obra, y la cabecera sobre todo
    const nombrarAlrededor = () => {
      document.querySelectorAll('[data-obra-encima]').forEach((el) => {
        if (seVe(el)) nombrar(el, 'obra-' + el.dataset.obraEncima);
      });
      nombrar(document.querySelector('.sh-top'), 'obra-cabecera');
    };

    const viaje = {
      recoger() {
        soltar();
        if (actual !== viaje) return;
        actual = null;
        raiz.classList.remove('obra-viaja', 'obra-encoge');
      }
    };
    actual = viaje;

    return new Promise((seguir) => {
      const antes = medir(salida.caja, salida.img);
      nombrar(salida.caja, 'obra');
      nombrarAlrededor();
      raiz.classList.add('obra-viaja');

      const transicion = document.startViewTransition(async () => {
        const cambiada = new Promise((listo) => { alCambiar = listo; });
        seguir();
        await cambiada;
        // la vista nueva, su montaje y la posicion de scroll que recupera el router
        await nextTick();
        await nextTick();
        await new Promise((listo) => setTimeout(listo));
        if (actual !== viaje) return;

        soltar();
        nombrarAlrededor();
        const destino = salida.llegada();
        if (!destino || !seVe(destino.caja)) return;
        const ahora = medir(destino.caja, destino.img);
        const fin = zoom(antes, ahora);
        raiz.style.setProperty('--obra-fin', fin);
        raiz.style.setProperty('--obra-ini', zoom(ahora, antes));
        // debajo va siempre la que llena la caja: si la antigua encoge, la nueva
        raiz.classList.toggle('obra-encoge', fin < 1);
        nombrar(destino.caja, 'obra');
      });
      transicion.ready.catch(() => {});
      vuelo = transicion.finished.catch(() => {}).then(viaje.recoger);
    });
  });
}
