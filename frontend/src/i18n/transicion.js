// Cambio de idioma con descifrado: en la vista que el usuario tiene delante,
// cada texto que cambia se vuelve jeroglificos un instante y se descifra ya en
// el otro idioma. Lo que queda fuera de la pantalla cambia de golpe, salvo que
// entre en ella (por scroll) mientras dura el cambio: entonces se descifra al
// llegar. Las demas vistas no se tocan: se pintan en el idioma nuevo al abrirse.
//
// Vue sigue siendo el dueno del texto: primero se deja que repinte en el idioma
// nuevo, se anotan los dos textos de cada nodo y solo entonces, antes de que el
// navegador pinte nada, se escriben los fotogramas a mano. El ultimo fotograma
// es siempre el texto de Vue; si Vue lo cambia a mitad, ese nodo se suelta.
import { nextTick } from 'vue';

// U+E000..E01B: assets/fonts/glifos.woff (scripts/glifos.mjs)
const GLIFOS = Array.from({ length: 28 }, (_, i) => String.fromCharCode(0xe000 + i));

const BARRIDO = 220; // de arriba abajo de la pantalla
const CIFRA = 190; // el texto viejo se vuelve glifos, de izquierda a derecha
const MITAD = 250; // con todo en glifos, la palabra toma la forma de la nueva
const DESCIFRA = 380; // la nueva aparece de izquierda a derecha
const TICK = 75; // cada glifo cambia de signo cada ~75ms
const VENTANA = 1400; // lo que entre en pantalla hasta aqui tambien se descifra

const SALTAR = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'TEMPLATE']);

const enCurso = new Set();
let fuenteLista = null;

function sinMovimiento() {
  return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// la fuente va incrustada en el CSS, pero hay que pedirla antes: si el primer
// fotograma la estrena, el navegador pinta ese instante con la de reserva
export function prepararGlifos() {
  if (!fuenteLista && document.fonts && document.fonts.load) {
    var muestra = GLIFOS.join('');
    fuenteLista = Promise.race([
      Promise.all([document.fonts.load('16px "Hanken Grotesk Variable"', muestra), document.fonts.load('16px "Gloock"', muestra)]),
      new Promise((r) => setTimeout(r, 400)),
    ]).catch(() => {});
  }
  return fuenteLista || Promise.resolve();
}

// ── recoger textos: por elemento padre y posicion, porque Vue a veces cambia el
// nodo de texto entero (textContent) en lugar de su valor ──

function recoger() {
  var textos = new Map();
  var marcadores = new Map();
  var paseo = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode(n) {
      var p = n.parentNode;
      if (!p || SALTAR.has(p.nodeName) || p.isContentEditable) return NodeFilter.FILTER_REJECT;
      // lo que pinta un tercero (el boton de Google) no se toca
      if (p.closest && p.closest('[data-sin-descifrado]')) return NodeFilter.FILTER_REJECT;
      return n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
    },
  });
  for (var n = paseo.nextNode(); n; n = paseo.nextNode()) {
    var p = n.parentNode;
    var hijos = textos.get(p);
    if (!hijos) textos.set(p, (hijos = new Map()));
    hijos.set(Array.prototype.indexOf.call(p.childNodes, n), n);
  }
  document.querySelectorAll('input[placeholder], textarea[placeholder]').forEach((el) => {
    if (el.placeholder.trim()) marcadores.set(el, el.placeholder);
  });
  return { textos, marcadores };
}

// posicion de un elemento en el arbol (etiqueta e indice de cada antepasado)
function caminos() {
  var memo = new Map();
  return function camino(el) {
    if (el === document.body || !el.parentElement) return 'b';
    var hecho = memo.get(el);
    if (hecho) return hecho;
    var padre = el.parentElement;
    var c = camino(padre) + '>' + el.nodeName + Array.prototype.indexOf.call(padre.children, el);
    memo.set(el, c);
    return c;
  };
}

function valoresDe(recogida) {
  var porPadre = new Map();
  var porCamino = new Map();
  var camino = caminos();
  recogida.textos.forEach((hijos, p) => {
    var m = new Map();
    var c = p.nodeType === 1 ? camino(p) : null;
    hijos.forEach((n, i) => {
      m.set(i, n.nodeValue);
      if (c) porCamino.set(c + '#' + i, { texto: n.nodeValue, padre: p });
    });
    porPadre.set(p, m);
  });
  return { porPadre, porCamino };
}

// ── un texto que se descifra ──

function azar(semilla) {
  var x = Math.sin(semilla * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

function crearPieza(escribir, leer, viejo, nuevo, ancla) {
  var largo = Math.max(viejo ? viejo.length : 0, nuevo.length);
  var semilla = Math.random() * 1000;
  var cifra = new Float32Array(largo);
  var resuelve = new Float32Array(largo);
  var fase = new Float32Array(largo);
  var tramoCifra = Math.min(CIFRA, 10 * largo);
  var tramoDescifra = Math.min(DESCIFRA, 14 * largo + 60);
  for (var i = 0; i < largo; i++) {
    var p = largo > 1 ? i / (largo - 1) : 0;
    // sin texto viejo (nodo recien creado) arranca ya en glifos
    cifra[i] = viejo == null ? -1 : p * tramoCifra + azar(semilla + i) * 40;
    resuelve[i] = MITAD + p * tramoDescifra + azar(semilla + i + 0.5) * 90;
    fase[i] = azar(semilla + i * 3.1) * TICK;
  }
  return {
    escribir, leer, viejo, nuevo, ancla, largo, cifra, resuelve, fase, semilla,
    inicio: 0, escrito: null, fin: MITAD + tramoDescifra + 90,
  };
}

function inicial(pieza) {
  return pieza.viejo != null ? pieza.viejo : fotograma(pieza, 0);
}

function fotograma(pieza, t) {
  var out = '';
  var origen = t < MITAD && pieza.viejo != null ? pieza.viejo : pieza.nuevo;
  var largo = origen.length;
  for (var i = 0; i < largo; i++) {
    var c = origen[i];
    // los espacios se quedan: se ve la forma de las palabras
    if (c === ' ' || c === '\n' || c === '\t' || c === '\u00a0') { out += c; continue; }
    if (t < pieza.cifra[i]) { out += c; continue; }
    if (t >= pieza.resuelve[i] && origen === pieza.nuevo) { out += c; continue; }
    var paso = Math.floor((t + pieza.fase[i]) / TICK);
    out += GLIFOS[Math.floor(azar(pieza.semilla + i * 7 + paso) * GLIFOS.length)];
  }
  return out;
}

// ── la transicion ──

function crearTransicion() {
  var activas = new Set();
  var pendientes = new Map(); // elemento observado -> piezas
  var raf = 0;
  var abierta = true;
  var observador = null;
  var cierre = 0;
  // reloj del descifrado: apurar() lo hace correr mas deprisa sin saltos
  var ritmo = 1;
  var base = { real: 0, propia: 0 };
  var alAcabar = [];

  function reloj(ahora) { return base.propia + (ahora - base.real) * ritmo; }

  function poner(pieza, valor) {
    pieza.escribir(valor);
    pieza.escrito = valor;
  }

  // si Vue ha tocado el texto desde el ultimo fotograma, el texto es suyo
  function soltada(pieza) {
    return !pieza.ancla.isConnected || (pieza.escrito !== null && pieza.leer() !== pieza.escrito);
  }

  function arrancar(pieza, retraso) {
    pieza.inicio = performance.now() + retraso;
    activas.add(pieza);
    if (!raf) raf = requestAnimationFrame(paso);
  }

  function paso(ahora) {
    raf = 0;
    activas.forEach((pieza) => {
      if (soltada(pieza)) { activas.delete(pieza); return; }
      var t = reloj(ahora) - pieza.inicio;
      if (t < 0) return;
      if (t >= pieza.fin) {
        poner(pieza, pieza.nuevo);
        activas.delete(pieza);
        return;
      }
      var v = fotograma(pieza, t);
      if (v !== pieza.escrito) poner(pieza, v);
    });
    if (activas.size) raf = requestAnimationFrame(paso);
    else if (!abierta) terminar();
  }

  function soltarPendientes() {
    pendientes.forEach((piezas) => piezas.forEach((pieza) => { if (!soltada(pieza)) poner(pieza, pieza.nuevo); }));
    pendientes.clear();
    if (observador) observador.disconnect();
  }

  function cerrarVentana() {
    abierta = false;
    soltarPendientes();
    window.removeEventListener('pagehide', acabarYa);
    if (!activas.size) terminar();
  }

  function terminar() {
    enCurso.delete(api);
    alAcabar.splice(0).forEach((listo) => listo());
  }

  // acaba en `ms` como mucho: lo de fuera de pantalla, ya; lo visible, mas deprisa
  function apurar(ms) {
    clearTimeout(cierre);
    cerrarVentana();
    if (!activas.size) return Promise.resolve();
    var ahora = performance.now();
    var propia = reloj(ahora);
    var queda = 0;
    activas.forEach((pieza) => { queda = Math.max(queda, pieza.inicio + pieza.fin - propia); });
    base = { real: ahora, propia };
    ritmo = Math.max(ritmo, queda / ms);
    return new Promise((listo) => {
      alAcabar.push(listo);
      // sin fotogramas (pestana oculta) tambien acaba
      cierre = setTimeout(acabarYa, ms + 120);
    });
  }

  // otro cambio de idioma o salir de la pagina: todo a su texto final ya
  function acabarYa() {
    clearTimeout(cierre);
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    activas.forEach((pieza) => { if (!soltada(pieza)) poner(pieza, pieza.nuevo); });
    activas.clear();
    cerrarVentana();
  }

  function preparar(piezas) {
    var alto = window.innerHeight;
    var ancho = window.innerWidth;
    var cajas = new Map();
    // primero se mide todo (una sola maquetacion) y despues se escribe
    piezas.forEach((pieza) => {
      var el = pieza.ancla.nodeType === 1 ? pieza.ancla : pieza.ancla.parentElement;
      if (!el) return;
      if (!cajas.has(el)) cajas.set(el, el.getBoundingClientRect());
      pieza.el = el;
    });
    observador = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => {
        if (!e.isIntersecting || !abierta) return;
        var lista = pendientes.get(e.target);
        if (!lista) return;
        pendientes.delete(e.target);
        observador.unobserve(e.target);
        lista.forEach((pieza) => { if (!soltada(pieza)) arrancar(pieza, 0); });
      });
    });
    piezas.forEach((pieza) => {
      if (!pieza.el) return;
      var r = cajas.get(pieza.el);
      var visible = r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < alto && r.right > 0 && r.left < ancho;
      poner(pieza, inicial(pieza));
      if (visible) {
        var y = Math.min(Math.max(r.top / alto, 0), 1);
        arrancar(pieza, y * BARRIDO);
      } else {
        var lista = pendientes.get(pieza.el);
        if (!lista) { pendientes.set(pieza.el, (lista = [])); observador.observe(pieza.el); }
        lista.push(pieza);
      }
    });
    cierre = setTimeout(cerrarVentana, VENTANA);
    window.addEventListener('pagehide', acabarYa);
  }

  var api = { preparar, acabarYa, apurar };
  return api;
}

// El cambio de tema fotografia la pagina, y en una foto los jeroglificos se
// quedan quietos: antes de hacerla, el descifrado tiene que haber acabado
export function apurarIdioma(ms) {
  return Promise.all(Array.from(enCurso, (tr) => tr.apurar(ms)));
}

// cambiar() hace el cambio reactivo; esta funcion lo envuelve con la animacion
export function transicionarIdioma(cambiar) {
  enCurso.forEach((tr) => tr.acabarYa());
  return descifrarCambio(cambiar);
}

// para el texto que llega despues (una traduccion): se descifra sin cortar lo
// que aun este en marcha
export async function descifrarCambio(cambiar) {
  if (typeof document === 'undefined' || sinMovimiento() || !window.IntersectionObserver) {
    cambiar();
    return;
  }
  await prepararGlifos();
  var antes = recoger();
  var viejos = valoresDe(antes);
  var viejosMarcadores = antes.marcadores;

  cambiar();
  await nextTick();

  var despues = recoger();
  var piezas = [];
  var camino = caminos();
  despues.textos.forEach((hijos, p) => {
    var previos = viejos.porPadre.get(p);
    var c = !previos && p.nodeType === 1 ? camino(p) : null;
    hijos.forEach((nodo, i) => {
      var nuevo = nodo.nodeValue;
      var viejo = previos ? previos.get(i) : undefined;
      // elemento nuevo (p. ej. la otra rama de un v-if): parte del texto que
      // habia en ese mismo sitio, si aquel elemento ya no esta en la pagina
      if (c) {
        var antiguo = viejos.porCamino.get(c + '#' + i);
        if (antiguo && !antiguo.padre.isConnected) viejo = antiguo.texto;
      }
      if (viejo === nuevo) return;
      piezas.push(crearPieza((v) => { nodo.nodeValue = v; }, () => nodo.nodeValue, viejo === undefined ? null : viejo, nuevo, nodo));
    });
  });
  despues.marcadores.forEach((nuevo, el) => {
    var viejo = viejosMarcadores.get(el);
    if (viejo === nuevo) return;
    piezas.push(crearPieza((v) => { el.placeholder = v; }, () => el.placeholder, viejo === undefined ? null : viejo, nuevo, el));
  });
  if (!piezas.length) return;

  var tr = crearTransicion();
  enCurso.add(tr);
  tr.preparar(piezas);
}
