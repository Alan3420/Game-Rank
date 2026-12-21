// Un panel lateral que se cierra arrastrandolo hacia su borde con el dedo.
// Sigue al dedo 1:1, el fondo se aclara a la par, y al soltar decide por la
// distancia o por la velocidad. Hacia dentro opone resistencia. Si se vuelve
// a tocar mientras regresa, se recoge desde donde este.
// El scroll vertical del panel sigue siendo del navegador (touch-action: pan-y).
var CURVA_VUELTA = 'cubic-bezier(0.32, 0.72, 0, 1)';

function desplazamiento(el) {
  var t = getComputedStyle(el).transform;
  return t && t !== 'none' ? new DOMMatrixReadOnly(t).m41 : 0;
}

export function arrastrarParaCerrar(panel, capa, alCerrar, puede) {
  var gesto = null;
  var fondo = getComputedStyle(capa).backgroundColor;

  function pintar(x) {
    panel.style.transform = 'translateX(' + x + 'px)';
    capa.style.setProperty('--velo', String(1 - Math.max(0, x) / panel.offsetWidth));
  }

  function abajo(e) {
    if (e.pointerType === 'mouse' || gesto || (puede && !puede())) return;
    gesto = { id: e.pointerId, x0: e.clientX, y0: e.clientY, base: 0, decidido: false, x: 0, muestras: [] };
  }

  function mueve(e) {
    if (!gesto || e.pointerId !== gesto.id) return;
    var dx = e.clientX - gesto.x0;
    var dy = e.clientY - gesto.y0;
    if (!gesto.decidido) {
      if (Math.hypot(dx, dy) < 8) return;
      // si es mas vertical que horizontal, es scroll: no es cosa nuestra
      if (Math.abs(dx) < Math.abs(dy) * 1.2) { gesto = null; return; }
      gesto.decidido = true;
      // lo que estuviera volviendo se queda donde esta y sigue desde ahi
      gesto.base = desplazamiento(panel);
      panel.getAnimations().forEach(function (a) { a.cancel(); });
      capa.getAnimations().forEach(function (a) { a.cancel(); });
      gesto.x0 = e.clientX - gesto.base;
      dx = gesto.base;
      capa.classList.add('es-arrastre');
      panel.setPointerCapture(gesto.id);
    }
    // hacia dentro cede poco y cada vez menos
    var x = dx >= 0 ? dx : -14 * (1 - Math.exp(dx / 50));
    gesto.x = x;
    gesto.muestras.push([e.timeStamp, x]);
    while (gesto.muestras.length > 2 && e.timeStamp - gesto.muestras[0][0] > 100) gesto.muestras.shift();
    pintar(x);
  }

  function arriba(e) {
    if (!gesto || e.pointerId !== gesto.id) return;
    var g = gesto;
    gesto = null;
    if (!g.decidido) return;
    var primera = g.muestras[0];
    var ultima = g.muestras[g.muestras.length - 1];
    var dt = Math.max(1, ultima[0] - primera[0]);
    // si el dedo ya se habia parado antes de soltar, no lleva velocidad
    var v = e.timeStamp - ultima[0] > 60 ? 0 : (ultima[1] - primera[1]) / dt;
    var ancho = panel.offsetWidth;
    var cierra = e.type !== 'pointercancel' && (v > 0.45 || (g.x > ancho * 0.35 && v > -0.1) || (v > 0.11 && g.x > 40));
    if (cierra) {
      var resto = ancho - g.x;
      var dura = Math.round(Math.min(300, Math.max(140, resto / Math.max(v, 1.2))));
      panel.animate([{ transform: 'translateX(' + g.x + 'px)' }, { transform: 'translateX(' + ancho + 'px)' }],
        { duration: dura, easing: 'cubic-bezier(0.2, 0.6, 0.35, 1)', fill: 'forwards' });
      capa.animate([{ backgroundColor: getComputedStyle(capa).backgroundColor }, { backgroundColor: 'rgba(10, 8, 6, 0)' }],
        { duration: dura, easing: 'linear', fill: 'forwards' }).onfinish = alCerrar;
      return;
    }
    // vuelve a su sitio
    var desde = getComputedStyle(capa).backgroundColor;
    panel.style.transform = '';
    capa.style.removeProperty('--velo');
    capa.classList.remove('es-arrastre');
    panel.animate([{ transform: 'translateX(' + g.x + 'px)' }, { transform: 'none' }], { duration: 380, easing: CURVA_VUELTA });
    capa.animate([{ backgroundColor: desde }, { backgroundColor: fondo }], { duration: 380, easing: CURVA_VUELTA });
  }

  // el fondo oscuro tampoco mueve la pagina de detras
  function quietoFondo(e) {
    if (e.target === capa && e.cancelable) e.preventDefault();
  }

  capa.addEventListener('touchmove', quietoFondo, { passive: false });
  panel.addEventListener('pointerdown', abajo);
  panel.addEventListener('pointermove', mueve);
  panel.addEventListener('pointerup', arriba);
  panel.addEventListener('pointercancel', arriba);
  return function () {
    capa.removeEventListener('touchmove', quietoFondo);
    panel.removeEventListener('pointerdown', abajo);
    panel.removeEventListener('pointermove', mueve);
    panel.removeEventListener('pointerup', arriba);
    panel.removeEventListener('pointercancel', arriba);
  };
}
