
// El cambio de tema, en dos sentidos. Al encender, el interruptor se
// sobrecarga y suelta una onda de choque ('impacto'); al apagar, se vuelve un
// agujero negro que se traga la luz de la sala ('pozo'). Lo que ocurre en el
// interruptor se dibuja en tema.css sobre una capa que se crea aqui. La
// deformacion es un filtro SVG que desplaza los pixeles de la pagina (texto,
// imagenes, videos) con un mapa que sigue al borde de la luz. Solo en
// Chromium, donde el filtro va por GPU; los demas se quedan sin deformar.

const SVG = 'http://www.w3.org/2000/svg';
const LADO = 512;
// en el mapa el radio va de 0 (centro) a 1 (borde de la imagen)
const CRESTA = 0.88;
const REBOTE = 0.75;
const FUERZA = 24;
// en el pozo, la orilla de la luz dentro de su mapa y de su espiral
const ORILLA = 0.7;
const ORILLA_ESPIRAL = 0.5;
const FUERZA_POZO = 18;
// ancho del borde difuminado de la luz (--tema-borde en tema.css): la onda
// va detras, porque ahi aun se transparenta el tema anterior, que no se mueve
const BORDE = 140;
// margen del filtro alrededor de la pantalla, por si se hace scroll a la vez
const MARGEN = 400;
export const CARGA_MS = 460;

const PARTES = {
  impacto: ['halo', 'anillo', 'anillo', 'nucleo', 'destello', 'frente'],
  pozo: ['espiral', 'frente', 'estela', 'disco', 'horizonte', 'eco'],
};

const compatible = () => !!navigator.userAgentData && 'startViewTransition' in document;

const campana = (radio, centro, ancho) => Math.exp(-(((radio - centro) / ancho) ** 2));

// De donde se lee cada pixel, segun su direccion desde el centro. El filtro
// lee de donde viene: para empujar hacia fuera hay que leer mas adentro.
const LECTURAS = {
  // la cresta empuja y detras deja un rebote mas debil hacia dentro
  impacto(ux, uy, radio) {
    const f = campana(radio, CRESTA, 0.045) - 0.4 * campana(radio, REBOTE, 0.05);
    return [-ux * f, -uy * f];
  },
  // al irse la luz, lo que deja detras cede un poco hacia ella y vuelve
  pozo(ux, uy, radio) {
    const f = campana(radio, ORILLA + 0.13, 0.07);
    return [ux * f, uy * f];
  },
};

// Los dibujos se hacen por tandas de filas: de una vez congelan la pagina
// mas de 100 ms, justo cuando esta entrando
const FILAS = 16;

// rojo = desplazamiento horizontal, verde = vertical; 128 es quieto
function* dibujarMapa(leer) {
  const lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = LADO;
  // en memoria: leerlo de la GPU con toDataURL para la pagina 300 ms
  const ctx = lienzo.getContext('2d', { willReadFrequently: true });
  const datos = ctx.createImageData(LADO, LADO);
  for (let j = 0; j < LADO; j++) {
    if (j % FILAS === 0) yield;
    for (let i = 0; i < LADO; i++) {
      const dx = (i + 0.5) / LADO * 2 - 1;
      const dy = (j + 0.5) / LADO * 2 - 1;
      const radio = Math.hypot(dx, dy) || 1;
      const [lx, ly] = leer(dx / radio, dy / radio, radio);
      const p = (j * LADO + i) * 4;
      datos.data[p] = Math.round(128 + 127 * lx);
      datos.data[p + 1] = Math.round(128 + 127 * ly);
      datos.data[p + 2] = 128;
      datos.data[p + 3] = 255;
    }
  }
  ctx.putImageData(datos, 0, 0);
  return lienzo.toDataURL();
}

// Hebras de luz en espiral, sin nada de la pagina: solo color. Las de fuera
// salen de la orilla de la luz; las de dentro rodean el agujero.
function* dibujarEspiral(fuera) {
  const lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = LADO;
  const ctx = lienzo.getContext('2d');
  const datos = ctx.createImageData(LADO, LADO);
  const hebras = (giro, n, filo) => (0.5 + 0.5 * Math.cos(n * giro)) ** filo;
  for (let j = 0; j < LADO; j++) {
    if (j % FILAS === 0) yield;
    for (let i = 0; i < LADO; i++) {
      const dx = (i + 0.5) / LADO * 2 - 1;
      const dy = (j + 0.5) / LADO * 2 - 1;
      const radio = Math.hypot(dx, dy);
      if (radio >= 1) continue;
      const angulo = Math.atan2(dy, dx);
      const giro = angulo - 2.4 * Math.log(radio + 0.02);
      const trama = 0.6 * hebras(giro, 3, 5) + 0.45 * hebras(giro + 0.7, 5, 9) + 0.3 * hebras(giro + 1.9, 11, 14);
      // lejos: cuanto queda de hebra. Con color crema junto a la luz y laton al
      // alejarse, para que parezca luz que se apaga
      const lejos = fuera ? Math.max(0, (radio - ORILLA_ESPIRAL) / (1 - ORILLA_ESPIRAL)) : radio;
      const entrada = fuera ? Math.min(1, Math.max(0, (radio - ORILLA_ESPIRAL * 0.72) / 0.12)) : Math.min(1, radio / 0.14);
      const alfa = Math.min(1, trama) * entrada * (1 - lejos) ** 1.6;
      const p = (j * LADO + i) * 4;
      const mezcla = fuera ? Math.min(1, lejos * 1.6) : 1;
      datos.data[p] = 244 - 40 * mezcla;
      datos.data[p + 1] = 242 - 80 * mezcla;
      datos.data[p + 2] = 238 - 142 * mezcla;
      datos.data[p + 3] = 255 * alfa;
    }
  }
  ctx.putImageData(datos, 0, 0);
  return lienzo;
}

function nodo(nombre, atributos, padre) {
  const el = document.createElementNS(SVG, nombre);
  poner(el, atributos);
  padre.appendChild(el);
  return el;
}

function poner(el, atributos) {
  for (const clave in atributos) el.setAttribute(clave, atributos[clave]);
}

let svg = null;
const mapas = {};
const espirales = {};
const filtros = {};

// un filtro por capa: cada una mide desde su propia esquina. La 0 es la pagina
function filtroDe(tipo, i) {
  const id = 'tema-' + tipo + '-' + i;
  if (filtros[id]) return filtros[id];
  const filtro = nodo('filter', { id, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse',
    'color-interpolation-filters': 'sRGB' }, svg);
  // fuera del mapa, nada se mueve
  nodo('feFlood', { 'flood-color': 'rgb(128,128,128)', result: 'quieto' }, filtro);
  const mapa = nodo('feImage', { href: mapas[tipo], preserveAspectRatio: 'none', result: 'anillo' }, filtro);
  nodo('feComposite', { in: 'anillo', in2: 'quieto', operator: 'over', result: 'mapa' }, filtro);
  const desplazar = nodo('feDisplacementMap', { in: 'SourceGraphic', in2: 'mapa', scale: 0,
    xChannelSelector: 'R', yChannelSelector: 'G', result: 'movido' }, filtro);
  // junto a los bordes se lee de fuera, donde no hay nada. En la pagina ahi va
  // el color de la pared; en un video, que llega hasta el borde, su imagen,
  // pero solo en una orla: mas adentro se veria doble lo que no tiene fondo
  const pared = i === 0 ? nodo('feFlood', { result: 'pared' }, filtro) : null;
  const dentro = pared ? null : nodo('feFlood', { result: 'dentro' }, filtro);
  if (dentro) nodo('feComposite', { in: 'SourceGraphic', in2: 'dentro', operator: 'out', result: 'orla' }, filtro);
  nodo('feComposite', { in: 'movido', in2: pared ? 'pared' : 'orla', operator: 'over' }, filtro);
  filtros[id] = { id, filtro, mapa, desplazar, pared, dentro };
  return filtros[id];
}

function* preparativos() {
  if (!('startViewTransition' in document)) return;
  espirales.espiral = yield* dibujarEspiral(true);
  espirales.estela = yield* dibujarEspiral(false);
  if (!compatible()) return;
  for (const tipo in LECTURAS) mapas[tipo] = yield* dibujarMapa(LECTURAS[tipo]);
  svg = nodo('svg', { width: 0, height: 0, 'aria-hidden': 'true', style: 'position:absolute;pointer-events:none' }, document.body);
  for (const tipo in LECTURAS) filtroDe(tipo, 0);
}

const pendiente = preparativos();

// Lo que falte por dibujar, de golpe: se ha pulsado antes de terminar
function acabarPreparativos() {
  while (!pendiente.next().done);
}

// En los ratos libres, para que todo este listo al pulsar. Una pagina animada
// a 240 Hz puede no quedar ociosa nunca: entonces, una tanda cada vez
export function prepararOnda() {
  const pedir = window.requestIdleCallback || ((f) => setTimeout(() => f({ timeRemaining: () => 0 }), 30));
  pedir(function tanda(rato) {
    let hecho = pendiente.next().done;
    while (!hecho && rato.timeRemaining() > 4) hecho = pendiente.next().done;
    if (!hecho) pedir(tanda, { timeout: 60 });
  }, { timeout: 3000 });
}

// El interruptor acumula la energia, o se abre en agujero negro. Resuelve
// cuando esta a punto de saltar; soltar() da paso a la segunda parte, junto
// con la transicion, y quitar() lo recoge todo.
export async function cargarInterruptor(foco, tipo) {
  acabarPreparativos();
  const capa = document.createElement('div');
  capa.className = 'tema-efecto es-' + tipo;
  capa.setAttribute('aria-hidden', 'true');
  for (const parte of PARTES[tipo]) {
    const el = parte === 'espiral' || parte === 'estela' ? espirales[parte] : document.createElement('span');
    el.className = 'tema-efecto__' + parte;
    capa.appendChild(el);
  }
  document.body.appendChild(capa);
  const clases = ['foco-carga-' + tipo, 'foco-suelta-' + tipo];
  foco.classList.add(clases[0]);
  await new Promise((listo) => setTimeout(listo, CARGA_MS));
  return {
    soltar() {
      capa.classList.add('is-suelta');
      foco.classList.replace(clases[0], clases[1]);
    },
    quitar() {
      capa.remove();
      foco.classList.remove(...clases);
    },
  };
}

// Sigue el borde de la luz (--tema-radio, animado en tema.css) hasta que
// acaba la transicion. Las capas son los bloques que la transicion captura
// aparte: el filtro de la pagina no los alcanza y llevan el suyo. Devuelve la
// funcion que la para.
export function lanzarOnda(tipo, x, y, alcance, capas) {
  acabarPreparativos();
  if (!svg) return () => {};
  const raiz = document.documentElement;
  // si un bloque llena la pantalla (el video de la portada), la pagina que
  // tapa no se ve y no hace falta deformarla
  const tapada = capas.some((el) => {
    const caja = el.getBoundingClientRect();
    return caja.left <= 0 && caja.right >= raiz.clientWidth && caja.top <= 100 && caja.bottom >= window.innerHeight;
  });
  // en la pagina el filtro va en html, y no mas adentro, para no descolocar
  // lo que lleva position: fixed
  const objetivos = [raiz, ...capas].slice(tapada ? 1 : 0).map((el, i) => {
    const pieza = filtroDe(tipo, tapada ? i + 1 : i);
    poner(pieza.desplazar, { scale: 0 });
    if (pieza.pared) poner(pieza.pared, { 'flood-color': document.querySelector('meta[name="theme-color"]').content });
    el.style.filter = 'url(#' + pieza.id + ')';
    return { el, ...pieza };
  });

  let cuadro = 0;
  let anterior = 0;
  let lentos = 0;
  const parar = () => {
    cancelAnimationFrame(cuadro);
    objetivos.forEach(({ el }) => { el.style.filter = ''; });
  };
  const seguir = (ahora) => {
    // si el equipo no llega, mejor la luz sola y fluida
    if (anterior && ahora - anterior > 50) lentos++;
    anterior = ahora;
    if (lentos > 4) return parar();

    // en el impacto crece el tema nuevo; en el pozo se retira el anterior
    const luz = getComputedStyle(raiz, tipo === 'pozo' ? '::view-transition-old(root)' : '::view-transition-new(root)');
    const borde = parseFloat(luz.getPropertyValue('--tema-radio')) || 0;
    const camino = Math.min(1, borde / (alcance + BORDE));
    let radio, fuerza;
    if (tipo === 'pozo') {
      radio = Math.max(1, borde / ORILLA);
      fuerza = Math.min(FUERZA_POZO, borde * 0.08) * Math.min(1, (1 - camino) * 2.5);
    } else {
      // nace con el circulo y se apaga del todo al llegar a la ultima esquina
      radio = Math.max(1, borde - BORDE * 0.75);
      fuerza = Math.min(FUERZA, radio * 0.05) * (1 - camino ** 3);
    }

    for (const { el, filtro, mapa, desplazar, dentro } of objetivos) {
      const caja = el.getBoundingClientRect();
      poner(filtro, { x: -caja.left - MARGEN, y: -caja.top - MARGEN,
        width: window.innerWidth + MARGEN * 2, height: window.innerHeight + MARGEN * 2 });
      poner(mapa, { x: x - caja.left - radio, y: y - caja.top - radio, width: radio * 2, height: radio * 2 });
      if (dentro) poner(dentro, { x: fuerza, y: fuerza,
        width: Math.max(0, caja.width - fuerza * 2), height: Math.max(0, caja.height - fuerza * 2) });
      desplazar.setAttribute('scale', (fuerza * 2).toFixed(2));
    }
    cuadro = requestAnimationFrame(seguir);
  };
  cuadro = requestAnimationFrame(seguir);
  return parar;
}
