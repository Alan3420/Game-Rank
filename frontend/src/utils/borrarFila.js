// La fila que se borra se apaga y su hueco se cierra: las de debajo suben a
// ocuparlo en vez de saltar. Solo se mueven las que estan a la vista
import { SALE } from './movimiento.js';

export function salidaDeFila(el, done) {
  if (!el.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    done();
    return;
  }
  // 120ms: --gd-t-salida; 240ms: --gd-t-capa
  el.style.pointerEvents = 'none';
  el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, easing: 'ease', fill: 'forwards' }).onfinish = function () {
    var siguientes = [];
    for (var s = el.nextElementSibling; s; s = s.nextElementSibling) {
      var arriba = s.getBoundingClientRect().top;
      if (arriba > window.innerHeight) break;
      siguientes.push([s, arriba]);
    }
    el.style.display = 'none';
    siguientes.forEach(function (par) {
      var dy = par[1] - par[0].getBoundingClientRect().top;
      if (dy) par[0].animate([{ transform: 'translateY(' + dy + 'px)' }, { transform: 'none' }], { duration: 240, easing: SALE });
    });
    done();
  };
}
