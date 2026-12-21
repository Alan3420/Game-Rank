// Añadir un juego es colgarlo: del clavo sale una linea que recorre el marco,
// y cuando el servidor lo confirma se cierra, la obra se asienta y se le
// enciende la luz. Las fases las dan los servicios de favoritos, asi que
// cualquier vista que marque su obra con v-cuelga lo tiene sin saber nada mas.
//
//   v-cuelga="id"         la obra: marco, balanceo y luz
//   v-cuelga.boton="id"   un boton: el marco se dibuja en su borde
//   v-cuelga.estado="id"  igual, pero solo al cambiar el estado
//   v-cuelga.latido="id"  un icono: late al colgarse
import { nextTick } from 'vue';

var VIVO = 1400;
// pasado el 1 las dos puntas se han encontrado abajo y la linea se ha enfriado
var CERRADO = 1.16;
var SALE = 'cubic-bezier(0.16, 1, 0.3, 1)';
var RECORRE = 'cubic-bezier(0.45, 0.05, 0.2, 1)';
var TONOS = { pendiente: '--gd-pending', jugando: '--gd-playing', pausado: '--gd-paused', completado: '--gd-completed' };

// id -> elementos en pantalla que representan ese juego
var piezas = new Map();
var enCurso = new Set();
var ultima = null;
// id -> momento en que ya se puede dibujar su marco
var aplazados = new Map();

function quieto() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate;
}

function apuntar(el, id) {
  el._cuelga.id = String(id);
  if (!piezas.has(el._cuelga.id)) piezas.set(el._cuelga.id, new Set());
  piezas.get(el._cuelga.id).add(el);
}

function borrar(el) {
  var grupo = piezas.get(el._cuelga.id);
  if (!grupo) return;
  grupo.delete(el);
  if (!grupo.size) piezas.delete(el._cuelga.id);
}

// Lleva una propiedad de donde este ahora a su destino: pulsar otra vez a
// mitad no da saltos
function llevar(el, prop, pasos, opciones) {
  var hechas = el._llevadas || (el._llevadas = {});
  var actual = getComputedStyle(el).getPropertyValue(prop).trim();
  if (hechas[prop]) hechas[prop].cancel();
  var fotogramas = [actual === 'none' ? (prop === 'rotate' ? '0deg' : '0') : actual].concat(pasos).map(function (v) {
    var f = {};
    f[prop] = String(v);
    if (opciones.paso) f.easing = opciones.paso;
    return f;
  });
  (opciones.en || []).forEach(function (donde, i) { fotogramas[i + 1].offset = donde; });
  var a = el.animate(fotogramas, {
    duration: opciones.dura, delay: opciones.tras || 0, easing: opciones.curva || SALE, fill: 'both'
  });
  hechas[prop] = a;
  return a;
}

function soltar(el, prop) {
  if (el._llevadas && el._llevadas[prop]) {
    el._llevadas[prop].cancel();
    delete el._llevadas[prop];
  }
}

function marcoDe(el, estado) {
  var c = el._cuelga;
  clearTimeout(c.fin);
  if (!c.marco) {
    c.marco = document.createElement('span');
    c.marco.className = 'cuelga-marco' + (c.boton ? ' cuelga-marco--boton' : '');
    c.marco.setAttribute('aria-hidden', 'true');
    c.marco.innerHTML = '<i class="cuelga-linea"><b></b><b></b><b></b><b></b><b></b><b></b></i>'
      + (c.boton ? '' : '<i class="cuelga-clavo"></i>');
    el.appendChild(c.marco);
    // para que la linea avance al mismo paso por todos los lados
    var ancho = el.offsetWidth || 3;
    c.marco.style.setProperty('--cuelga-t', (ancho / 2 / (ancho + (el.offsetHeight || 2))).toFixed(3));
  }
  c.marco.style.setProperty('--cuelga-tono', 'var(' + (TONOS[estado] || '--gd-brass') + ')');
  llevar(c.marco, 'opacity', [1], { dura: 120 });
  return c.marco;
}

function retirar(el, espera) {
  var c = el._cuelga;
  clearTimeout(c.fin);
  c.fin = setTimeout(function () {
    var marco = c.marco;
    if (!marco) return;
    llevar(marco, 'opacity', [0], { dura: 420, curva: 'ease-out' }).onfinish = function () {
      marco.remove();
      if (c.marco === marco) c.marco = null;
      soltar(el, 'translate');
      soltar(el, 'rotate');
    };
  }, espera);
}

// la luz va suelta sobre la obra, no dentro del marco, para fundirse con ella
export function iluminar(el, espera) {
  var luz = document.createElement('span');
  luz.className = 'cuelga-luz';
  luz.setAttribute('aria-hidden', 'true');
  el.appendChild(luz);
  var a = luz.animate([{ opacity: 0 }, { opacity: 1, offset: 0.35 }, { opacity: 0 }], {
    duration: 1300, delay: espera === undefined ? 380 : espera, easing: 'ease-in-out', fill: 'both'
  });
  a.onfinish = function () { luz.remove(); };
}

// una obra grande se balancea menos grados para moverse lo mismo
function balanceo(el) {
  return Math.min(1.3, 300 / Math.max(el.getBoundingClientRect().width, 1));
}

// la obra a pantalla completa no tiene marco que dibujar
function aSangre(el) {
  return el.getBoundingClientRect().width > document.documentElement.clientWidth;
}

var fases = {
  // al pulsar: la obra se levanta y la linea empieza a salir del clavo
  empieza: function (el) {
    var c = el._cuelga;
    var marco = marcoDe(el, null);
    var linea = marco.querySelector('.cuelga-linea');
    llevar(linea, '--cuelga', [0.3], { dura: 900 });
    if (c.boton) return;
    llevar(marco.querySelector('.cuelga-clavo'), 'scale', [1], { dura: 240 });
    llevar(el, 'translate', ['0 -5px'], { dura: 320 });
  },

  alta: function (el, estado) {
    var c = el._cuelga;
    var marco = marcoDe(el, estado);
    llevar(marco.querySelector('.cuelga-linea'), '--cuelga', [CERRADO], { dura: 660, curva: RECORRE });
    if (!c.boton) {
      var g = balanceo(el);
      llevar(marco.querySelector('.cuelga-clavo'), 'scale', [1], { dura: 200 });
      llevar(el, 'translate', ['0 0'], { dura: 420, tras: 240, curva: 'cubic-bezier(0.5, 0, 0.3, 1)' });
      llevar(el, 'rotate', [-g + 'deg', g * 0.55 + 'deg', -g * 0.25 + 'deg', '0deg'], {
        dura: 1150, tras: 240, curva: 'linear', paso: 'ease-in-out', en: [0.18, 0.46, 0.74]
      });
      iluminar(el);
    }
    retirar(el, c.boton ? 760 : VIVO);
  },

  // ya estaba colgada: solo cambia el color de su marco
  estado: function (el, estado) {
    var linea = marcoDe(el, estado).querySelector('.cuelga-linea');
    soltar(linea, '--cuelga');
    llevar(linea, '--cuelga', [CERRADO], { dura: 740, curva: RECORRE });
    retirar(el, 1150);
  },

  // no se pudo: la linea vuelve al clavo
  falla: function (el) {
    var c = el._cuelga;
    if (!c.marco) return;
    llevar(c.marco.querySelector('.cuelga-linea'), '--cuelga', [0], { dura: 380 });
    if (!c.boton) llevar(el, 'translate', ['0 0'], { dura: 380 });
    retirar(el, 260);
  },

  baja: function (el) {
    var c = el._cuelga;
    var marco = marcoDe(el, null);
    var linea = marco.querySelector('.cuelga-linea');
    if (!linea._llevadas) llevar(linea, '--cuelga', [CERRADO], { dura: 1 }).finish();
    llevar(linea, '--cuelga', [0], { dura: 460, curva: RECORRE });
    if (!c.boton) {
      llevar(marco.querySelector('.cuelga-clavo'), 'scale', [1], { dura: 120 });
      llevar(el, 'translate', ['0 4px', '0 0'], { dura: 460, curva: 'ease-in-out' });
    }
    retirar(el, 360);
  }
};

function latir(el) {
  nextTick(function () {
    el.animate([{ scale: 0.6 }, { scale: 1.18, offset: 0.45 }, { scale: 1 }], { duration: 480, easing: SALE });
  });
}

function representar(el, fase, estado) {
  var c = el._cuelga;
  if (quieto()) return;
  if (c.latido) {
    if (fase === 'alta') latir(el);
    return;
  }
  if (c.estado !== (fase === 'estado') && (c.estado || c.boton)) return;
  if (!c.boton && aSangre(el)) return;
  fases[fase](el, estado);
}

function avisar(id, fase, estado) {
  ultima = { id: String(id), fase: fase, estado: estado, cuando: performance.now() };
  (piezas.get(ultima.id) || []).forEach(function (el) { representar(el, fase, estado); });
}

// Envuelve la peticion que cuelga un juego
export async function alColgar(id, estado, peticion) {
  enCurso.add(String(id));
  avisar(id, 'empieza');
  try {
    var datos = await peticion();
    avisar(id, 'alta', estado);
    return datos;
  } catch (error) {
    avisar(id, 'falla');
    throw error;
  } finally {
    enCurso.delete(String(id));
  }
}

// El ultimo juego colgado, si acaba de pasar
export function recienColgado(ms) {
  return ultima && ultima.fase === 'alta' && performance.now() - ultima.cuando < ms ? ultima.id : null;
}

export function seEstaColgando(id) {
  return enCurso.has(String(id));
}

export function alDescolgar(id) {
  avisar(id, 'baja');
}

export function alCambiarEstado(id, estado) {
  avisar(id, 'estado', estado);
}

// La obra va de camino a otro sitio: su marco espera a que llegue
export function aplazarMarco(id, ms) {
  aplazados.set(String(id), ms);
}

export const cuelga = {
  mounted: function (el, binding) {
    var m = binding.modifiers;
    el._cuelga = { boton: !!(m.boton || m.estado), estado: !!m.estado, latido: !!m.latido, marco: null, fin: 0 };
    apuntar(el, binding.value);
    // al cambiar de sala la obra se vuelve a montar: el marco se dibuja en
    // su sitio nuevo
    var u = ultima;
    if (u && u.id === el._cuelga.id && !el._cuelga.boton && !el._cuelga.latido
      && (u.fase === 'estado' || u.fase === 'alta') && performance.now() - u.cuando < 300) {
      var espera = aplazados.get(u.id) || 0;
      aplazados.delete(u.id);
      if (!espera) representar(el, u.fase, u.estado);
      else el._cuelga.fin = setTimeout(function () { representar(el, u.fase, u.estado); }, espera);
    }
  },
  updated: function (el, binding) {
    if (String(binding.value) === el._cuelga.id) return;
    borrar(el);
    apuntar(el, binding.value);
  },
  beforeUnmount: function (el) {
    borrar(el);
    clearTimeout(el._cuelga.fin);
  }
};
