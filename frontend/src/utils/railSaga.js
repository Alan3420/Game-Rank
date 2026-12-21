// Sala completa: al colgar el juego que faltaba, la luz sale de su clavo y
// recorre el rail hacia las dos puntas. A su paso saltan los clavos y se
// enciende cada obra; arriba, las marcas suben en el mismo orden.
import { iluminar } from './colgar.js';

// ease-out cuadratica exacta, para saber cuando pasa la luz por cada clavo
var FRENA = 'cubic-bezier(0.3333, 0.6667, 0.6667, 1)';
var SALE = 'cubic-bezier(0.16, 1, 0.3, 1)';

function pieza(clase, estilo) {
  var el = document.createElement('i');
  el.className = clase;
  el.style.cssText = estilo;
  return el;
}

// Devuelve como apagarlo si la saga deja de estar completa o se sale
export function encenderRail(raiz, id, alAcabar) {
  var linea = raiz.querySelector('.gs__line');
  var origen = linea.querySelector('[data-juego="' + id + '"]');
  var hechas = [];
  var ancho = linea.offsetWidth;
  // se mide todo antes de tocar nada
  var muro = linea.parentElement.getBoundingClientRect();
  var juegos = Array.from(linea.querySelectorAll('.gs__entry')).map(function (li) {
    var caja = li.getBoundingClientRect();
    return { li: li, x: li.offsetLeft + 25.5, aLaVista: caja.right > muro.left && caja.left < muro.right };
  });
  var x0 = origen.offsetLeft + 25.5;
  var dura = Math.min(1700, Math.max(900, Math.max(x0, ancho - x0) * 0.9));

  function mover(el, pasos, opciones) {
    var a = el.animate(pasos, opciones);
    hechas.push(a);
    return a;
  }

  var capa = document.createElement('li');
  capa.className = 'gs__luces';
  capa.setAttribute('aria-hidden', 'true');
  var rail = pieza('gs__encendido', 'transform-origin:' + x0 + 'px 50%');
  var izquierda = pieza('gs__chispa gs__chispa--izq', 'left:' + x0 + 'px');
  var derecha = pieza('gs__chispa', 'left:' + x0 + 'px');
  capa.append(rail, izquierda, derecha);
  linea.appendChild(capa);

  mover(rail, [{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: dura, easing: FRENA, fill: 'backwards' });
  [[izquierda, -x0], [derecha, ancho - x0]].forEach(function (par) {
    mover(par[0], [{ transform: 'none' }, { transform: 'translateX(' + par[1] + 'px)' }], { duration: dura, easing: FRENA, fill: 'both' });
    mover(par[0], [{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { duration: dura, fill: 'both' });
  });

  var marcas = raiz.querySelectorAll('.gs__tick');
  juegos.forEach(function (juego) {
    var li = juego.li;
    var d = juego.x - x0;
    var lado = d < 0 ? x0 : ancho - x0;
    var paso = dura * (1 - Math.sqrt(1 - Math.min(1, Math.abs(d) / lado)));
    if (juego.aLaVista) mover(li.querySelector('.gs__hook'), [{ scale: 1 }, { scale: 2.1, offset: 0.25 }, { scale: 1 }], {
      pseudoElement: '::before', duration: 720, delay: paso, easing: SALE
    });
    if (li.classList.contains('is-coming')) return;
    var marca = marcas[li.dataset.marca];
    if (marca) {
      mover(marca, [{ transform: 'none' }, { transform: 'scaleY(2.6)', offset: 0.3 }, { transform: 'none' }], {
        duration: 620, delay: paso, easing: SALE
      });
    }
    if (li === origen || !juego.aLaVista) return;
    var obra = li.querySelector('.gs__cuelga');
    iluminar(obra, paso + 40);
    var g = d < 0 ? 0.9 : -0.9;
    mover(obra, [{ rotate: '0deg' }, { rotate: g + 'deg' }, { rotate: -g * 0.5 + 'deg' }, { rotate: '0deg' }], {
      duration: 900, delay: paso + 40, easing: 'ease-in-out'
    });
  });

  var claim = raiz.querySelector('.gs__claim');
  var tinta = getComputedStyle(claim);
  mover(claim, [{ color: tinta.color }, { color: tinta.getPropertyValue('--gd-brass'), offset: 0.3 }, { color: tinta.color }], {
    duration: 1500, delay: dura * 0.55, easing: 'ease-in-out'
  });

  var fin = setTimeout(function () {
    alAcabar();
    mover(capa, [{ opacity: 1 }, { opacity: 0 }], { duration: 600, easing: 'ease-out', fill: 'forwards' })
      .onfinish = function () { capa.remove(); };
  }, dura + 260);

  return function () {
    clearTimeout(fin);
    hechas.forEach(function (a) { a.onfinish = null; a.cancel(); });
    capa.remove();
  };
}
