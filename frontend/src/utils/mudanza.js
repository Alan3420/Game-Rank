// Cambiar el estado de un juego lo muda de sala: la obra sale de su hueco y
// viaja hasta el nuevo. Si la sala no esta a la vista entra por el indice
// fijo, que cuenta una mas; en movil no lo hay y se va hacia su sala.
import { nextTick } from 'vue';
import { aplazarMarco } from './colgar.js';

var CURVA = 'cubic-bezier(0.5, 0.05, 0.1, 1)';

function pieza(raiz, id) {
  return raiz.querySelector('[data-pieza="' + id + '"]');
}

function aLaVista(caja, techo) {
  var alto = window.innerHeight;
  var visible = Math.min(caja.bottom, alto) - Math.max(caja.top, techo);
  return visible > caja.height * 0.4;
}

// latido del numero de la sala que recibe la obra
function contarUna(raiz, sala) {
  raiz.querySelectorAll('[data-cuenta="' + sala + '"]').forEach(function (el) {
    el.animate([
      { scale: 1 },
      { scale: 1.5, color: getComputedStyle(el).getPropertyValue('--gd-frame'), offset: 0.35 },
      { scale: 1 }
    ], { duration: 620, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
  });
}

function volarASuHueco(obra, desde, hasta) {
  var dx = desde.left - hasta.left;
  var dy = desde.top - hasta.top;
  var dura = Math.min(980, Math.max(560, 480 + Math.hypot(dx, dy) * 0.45));
  var li = obra.closest('[data-pieza]');
  li.classList.add('es-mudanza');
  li.style.setProperty('--mudanza', dura + 'ms');

  obra.animate([
    { transform: 'translate(' + dx + 'px, ' + dy + 'px)' },
    { transform: 'none' }
  ], { duration: dura, easing: CURVA });
  // se separa de la pared por el camino
  obra.animate([{ scale: desde.width / hasta.width }, { scale: 1.05, offset: 0.45 }, { scale: 1 }],
    { duration: dura, easing: 'ease-in-out' });
  setTimeout(function () { li.classList.remove('es-mudanza'); }, dura + 500);
  return dura;
}

function volarAlIndice(foto, desde, enlace) {
  // cuelga del indice, no de la pagina: si se hace scroll, llega igual
  var indice = enlace.parentElement;
  var base = indice.getBoundingClientRect();
  var destino = enlace.getBoundingClientRect();
  var copia = document.createElement('span');
  copia.className = 'mudanza-copia';
  copia.setAttribute('aria-hidden', 'true');
  copia.style.cssText = 'left:' + (desde.left - base.left) + 'px;top:' + (desde.top - base.top)
    + 'px;width:' + desde.width + 'px;height:' + desde.height + 'px';
  var img = document.createElement('img');
  img.src = foto;
  img.alt = '';
  copia.appendChild(img);
  indice.appendChild(copia);

  var dx = destino.left + destino.width / 2 - (desde.left + desde.width / 2);
  var dy = destino.top + destino.height / 2 - (desde.top + desde.height / 2);
  var dura = 760;
  copia.animate([
    { transform: 'none', opacity: 1 },
    { opacity: 1, offset: 0.72 },
    { transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(' + 26 / desde.width + ')', opacity: 0 }
  ], { duration: dura, easing: CURVA, fill: 'forwards' }).onfinish = function () { copia.remove(); };
  return dura;
}

export async function mudarDeSala(raiz, id, sala, cambiar) {
  var vieja = raiz && pieza(raiz, id);
  var obra = vieja && vieja.querySelector('.pz__hang');
  if (!obra || !obra.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    cambiar();
    return;
  }
  var desde = obra.getBoundingClientRect();
  var imagen = obra.querySelector('img');
  var foto = imagen && (imagen.currentSrc || imagen.src);

  // el marco del color nuevo se dibuja al llegar, no por el camino
  aplazarMarco(id, 900);
  vieja.classList.add('se-muda');
  cambiar();
  await nextTick();

  var nueva = pieza(raiz, id);
  if (nueva === vieja) nueva = Array.from(raiz.querySelectorAll('[data-pieza="' + id + '"]')).find(function (el) { return el !== vieja; });
  if (!nueva) return;
  // sin la entrada normal: la obra ya entra volando
  nueva.classList.add('es-mudanza');
  var destino = nueva.querySelector('.pz__hang');
  var hasta = destino.getBoundingClientRect();

  var enlace = raiz.querySelector('[data-sala="' + sala + '"]');
  var techo = 72;
  document.querySelectorAll('[data-barra-fija]').forEach(function (b) {
    var c = b.getBoundingClientRect();
    if (c.top <= 90) techo = Math.max(techo, c.bottom);
  });
  var cajaEnlace = enlace && enlace.getBoundingClientRect();
  // en movil el indice no se queda fijo y el aviso lo tapa
  var indiceVisible = cajaEnlace && getComputedStyle(enlace.parentElement).position === 'sticky'
    && cajaEnlace.top >= 60 && cajaEnlace.bottom <= window.innerHeight;

  var dura;
  if (!aLaVista(hasta, techo) && indiceVisible && foto) {
    nueva.classList.remove('es-mudanza');
    dura = volarAlIndice(foto, desde, enlace);
  } else {
    dura = volarASuHueco(destino, desde, hasta);
  }
  setTimeout(function () { contarUna(raiz, sala); }, dura * 0.86);
}

var huecos = new WeakMap();

function huecoDe(li) {
  return { alto: li.offsetTop, izquierda: li.offsetLeft, ancho: li.offsetWidth };
}

// Cuando salen varias a la vez hay que medirlas antes: al soltar la primera
// ya se han movido las demas
export function medirHuecos(lista) {
  Array.from(lista.children).map(function (li) { return [li, huecoDe(li)]; })
    .forEach(function (par) { huecos.set(par[0], par[1]); });
}

// Vue no corta las entradas a medias al reordenar, y su animacion tapa el
// desplazamiento: se cortan aqui y las que siguen acaban de aparecer aparte
export async function cortarEntradas(lista, nombre) {
  var activa = nombre + '-enter-active';
  var medias = Array.from(lista.querySelectorAll(':scope > .' + activa)).map(function (li) {
    return [li, getComputedStyle(li).opacity];
  });
  medias.forEach(function (par) { par[0].classList.remove(activa); });
  await nextTick();
  medias.forEach(function (par) {
    if (!par[0].isConnected || par[0].classList.contains(nombre + '-leave-active')) return;
    par[0].animate([{ opacity: par[1] }, { opacity: 1 }], { duration: 240, easing: 'ease-out' });
  });
}

// Al salir de una lista, la pieza deja su hueco enseguida para que las demas
// se deslicen a su sitio en vez de saltar
export function soltarHueco(li) {
  var hueco = huecos.get(li) || huecoDe(li);
  li.style.position = 'absolute';
  li.style.top = hueco.alto + 'px';
  li.style.left = hueco.izquierda + 'px';
  li.style.width = hueco.ancho + 'px';
}
