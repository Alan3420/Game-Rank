// Un aviso que se aparta con el dedo hacia cualquiera de los dos lados.
// Sigue al dedo 1:1 y se apaga segun se aleja; al soltar decide por la
// distancia o por la velocidad, como el panel de cuenta. Si no llega, vuelve.
// Tocarlo mientras vuelve lo recoge desde donde este. El raton no lo arrastra.
import { CAJON } from './movimiento.js';

function desplazamiento(el) {
  var t = getComputedStyle(el).transform;
  return t && t !== 'none' ? new DOMMatrixReadOnly(t).m41 : 0;
}

// el primer quinto del recorrido no lo apaga: un aviso a medio transparentar
// deja leer la pagina por detras y se ensucia
function apagado(x, ancho) {
  var recorrido = Math.min(1, Math.abs(x) / ancho);
  return 1 - Math.max(0, recorrido - 0.2) / 0.8 * 0.75;
}

export function deslizarParaDescartar(el, { alDescartar, alEmpezar, alSoltar }) {
  var gesto = null;
  var regreso = null;

  function pintar(x) {
    el.style.transform = 'translateX(' + x + 'px)';
    el.style.opacity = String(apagado(x, el.offsetWidth));
  }

  function limpiar() {
    el.style.transform = '';
    el.style.opacity = '';
    el.classList.remove('es-arrastre');
  }

  function volver(x) {
    var desde = apagado(x, el.offsetWidth);
    limpiar();
    regreso = el.animate([
      { transform: 'translateX(' + x + 'px)', opacity: desde },
      { transform: 'none', opacity: 1 },
    ], { duration: 380, easing: CAJON });
    regreso.onfinish = function () { regreso = null; };
  }

  function abajo(e) {
    if (e.pointerType === 'mouse' || gesto) return;
    gesto = { id: e.pointerId, x0: e.clientX, y0: e.clientY, decidido: false, x: 0, muestras: [], cogido: null };
    // si iba de vuelta, el dedo lo para alli mismo
    if (regreso && regreso.playState === 'running') {
      var x = desplazamiento(el);
      regreso.cancel();
      regreso = null;
      pintar(x);
      gesto.cogido = x;
    }
  }

  function mueve(e) {
    if (!gesto || e.pointerId !== gesto.id) return;
    var dx = e.clientX - gesto.x0;
    var dy = e.clientY - gesto.y0;
    if (!gesto.decidido) {
      if (Math.hypot(dx, dy) < 8) return;
      // mas vertical que horizontal: no es un gesto para el aviso
      if (Math.abs(dx) < Math.abs(dy) * 1.2) {
        if (gesto.cogido !== null) volver(gesto.cogido);
        gesto = null;
        return;
      }
      gesto.decidido = true;
      var base = gesto.cogido !== null ? gesto.cogido : 0;
      gesto.x0 = e.clientX - base;
      dx = base;
      el.classList.add('es-arrastre');
      el.setPointerCapture(gesto.id);
      if (alEmpezar) alEmpezar();
    }
    gesto.x = dx;
    gesto.muestras.push([e.timeStamp, dx]);
    while (gesto.muestras.length > 2 && e.timeStamp - gesto.muestras[0][0] > 100) gesto.muestras.shift();
    pintar(dx);
  }

  function arriba(e) {
    if (!gesto || e.pointerId !== gesto.id) return;
    var g = gesto;
    gesto = null;
    if (!g.decidido) {
      // lo habia parado un toque que no llego a arrastrar: sigue volviendo
      if (g.cogido !== null) volver(g.cogido);
      return;
    }
    var primera = g.muestras[0];
    var ultima = g.muestras[g.muestras.length - 1];
    var dt = Math.max(1, ultima[0] - primera[0]);
    // si el dedo se habia parado antes de soltar, no lleva velocidad
    var v = e.timeStamp - ultima[0] > 60 ? 0 : (ultima[1] - primera[1]) / dt;
    var ancho = el.offsetWidth;
    var lado = g.x === 0 ? Math.sign(v) : Math.sign(g.x);
    // la velocidad cuenta solo si va hacia el mismo lado que el aviso
    var va = v * lado;
    var descarta = e.type !== 'pointercancel' && lado !== 0
      && (va > 0.45 || (Math.abs(g.x) > ancho * 0.35 && va > -0.1) || (va > 0.11 && Math.abs(g.x) > 40));
    if (descarta) {
      var fin = lado * (ancho + 24);
      var dura = Math.round(Math.min(300, Math.max(140, Math.abs(fin - g.x) / Math.max(va, 1.2))));
      el.animate([
        { transform: 'translateX(' + g.x + 'px)', opacity: apagado(g.x, ancho) },
        { transform: 'translateX(' + fin + 'px)', opacity: 0 },
      ], { duration: dura, easing: 'cubic-bezier(0.2, 0.6, 0.35, 1)', fill: 'forwards' }).onfinish = alDescartar;
      return;
    }
    volver(g.x);
    if (alSoltar) alSoltar();
  }

  el.addEventListener('pointerdown', abajo);
  el.addEventListener('pointermove', mueve);
  el.addEventListener('pointerup', arriba);
  el.addEventListener('pointercancel', arriba);
  return function () {
    el.removeEventListener('pointerdown', abajo);
    el.removeEventListener('pointermove', mueve);
    el.removeEventListener('pointerup', arriba);
    el.removeEventListener('pointercancel', arriba);
  };
}
