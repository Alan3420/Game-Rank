// Entradas al llegar con el scroll: lo que aun no se ha visto espera, y cada
// pieza entra cuando asoma. Si asoman varias a la vez, entran en fila.
// Sin IntersectionObserver o con movimiento reducido no se oculta nada.
// margen: cuanto tiene que asomar por abajo antes de entrar
export function prepararEntradas(raiz, selector, alEntrar, margen) {
  if (!raiz || !('IntersectionObserver' in window)
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;

  var vigia = new IntersectionObserver(function (vistas) {
    var turno = 0;
    vistas.forEach(function (v) {
      if (!v.isIntersecting) return;
      vigia.unobserve(v.target);
      // se ha saltado por encima: ya esta puesta cuando se vuelva a subir
      if (v.boundingClientRect.bottom < 0) {
        delete v.target.dataset.entra;
        return;
      }
      var espera = turno * 75;
      turno++;
      v.target.style.setProperty('--turno', espera + 'ms');
      v.target.dataset.entra = 'si';
      if (alEntrar) alEntrar(v.target, espera);
    });
  }, { rootMargin: '100000px 0px ' + (margen || '-8%') + ' 0px' });

  raiz.querySelectorAll(selector).forEach(function (el) {
    el.dataset.entra = 'espera';
    vigia.observe(el);
  });
  return vigia;
}

// Cuenta desde cero hasta el valor que ya esta escrito, con sus decimales.
// Escribe en el mismo nodo de texto que maneja Vue: si lo sustituyera, Vue
// dejaria de poder actualizar la cifra. Si Vue la cambia mientras cuenta,
// manda Vue y la cuenta se para
export function contarHasta(el, espera) {
  var nodo = el.firstChild;
  if (!nodo || nodo.nodeType !== 3 || el.childNodes.length !== 1) return;
  var texto = nodo.nodeValue.trim();
  if (!/^\d+(\.\d+)?$/.test(texto)) return;
  var final = Number(texto);
  var decimales = (texto.split('.')[1] || '').length;
  var dura = 900;
  // el hueco de la cifra final ya esta reservado: lo de al lado no se mueve
  el.style.minWidth = el.getBoundingClientRect().width + 'px';
  var escrito = nodo.nodeValue = (0).toFixed(decimales);
  var inicio = performance.now() + (espera || 0);

  requestAnimationFrame(function paso(ahora) {
    if (!el.isConnected || nodo.nodeValue !== escrito) {
      el.style.minWidth = '';
      return;
    }
    var t = Math.min(1, Math.max(0, (ahora - inicio) / dura));
    escrito = nodo.nodeValue = t === 1 ? texto : (final * (1 - Math.pow(1 - t, 3))).toFixed(decimales);
    if (t < 1) requestAnimationFrame(paso);
    else el.style.minWidth = '';
  });
}
