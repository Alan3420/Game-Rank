// La ficha del juego como una exposicion: el scroll cuelga la obra en la
// pared, recorre el pasillo de capturas y va revelando las cartelas.
// - Sin secuestrar el scroll: todo va ligado al scroll nativo (scrub).
// - Con "reducir movimiento" no se monta nada y el CSS muestra la version
//   estatica completa (clase is-animated ausente).
// - El pasillo horizontal solo existe en pantallas anchas; en movil las
//   capturas se deslizan con el dedo (scroll-snap nativo).
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

function parte(raiz, nombre) {
  return raiz.querySelector('[data-expo="' + nombre + '"]');
}

// Escala que hace que la obra enmarcada cubra toda la pantalla fija,
// calculada desde su centro (no tiene por que estar centrada en vertical)
export function escalaParaCubrir(obra, escenario) {
  var ancho = obra.offsetWidth;
  var alto = obra.offsetHeight;
  var centroX = obra.offsetLeft + ancho / 2;
  var centroY = obra.offsetTop + alto / 2;
  var vw = escenario.clientWidth;
  var vh = escenario.clientHeight;
  var necesarioX = (2 * Math.max(centroX, vw - centroX)) / ancho;
  var necesarioY = (2 * Math.max(centroY, vh - centroY)) / alto;
  return Math.max(necesarioX, necesarioY) * 1.02;
}

function montarEntrada(raiz) {
  var escenario = parte(raiz, 'stage');
  var fijo = parte(raiz, 'pin');
  var obra = parte(raiz, 'hang');
  if (!escenario || !fijo || !obra) return;

  var imagen = parte(raiz, 'foto');

  var tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: escenario,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.6,
      invalidateOnRefresh: true
    }
  });

  tl.fromTo(obra, { scale: function () { return escalaParaCubrir(obra, fijo); } }, { scale: 1, duration: 1 }, 0);
  if (imagen) tl.fromTo(imagen, { scale: 1.14 }, { scale: 1, duration: 1 }, 0);
  // el filete se funde mientras la separacion se abre: la obra se asienta
  tl.fromTo(parte(raiz, 'frame'), { opacity: 0, '--gx-frame': 0 }, { opacity: 1, duration: 0.3, ease: 'power1.out' }, 0.4);
  tl.to(parte(raiz, 'frame'), { '--gx-frame': 1, duration: 0.5, ease: 'power2.out' }, 0.4);
  tl.fromTo(parte(raiz, 'shade'), { opacity: 1 }, { opacity: 0, duration: 0.45 }, 0);
  tl.fromTo(parte(raiz, 'title'), { opacity: 1, y: 0 }, { opacity: 0, y: -48, duration: 0.3 }, 0.04);
  tl.fromTo(parte(raiz, 'cue'), { opacity: 1 }, { opacity: 0, duration: 0.08 }, 0);
  tl.fromTo(parte(raiz, 'light'), { opacity: 0 }, { opacity: 1, duration: 0.4 }, 0.62);
  tl.fromTo(parte(raiz, 'plate'), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.25 }, 0.8);
  // un ultimo tramo quieto: la obra ya colgada antes de seguir bajando
  tl.to({}, { duration: 0.2 });
}

// Con los datos aun de camino la obra ya se ve como al principio del
// recorrido, pero el scroll todavia no la mueve
function prepararEntrada(raiz) {
  var fijo = parte(raiz, 'pin');
  var obra = parte(raiz, 'hang');
  if (!fijo || !obra) return;
  gsap.set(obra, { scale: escalaParaCubrir(obra, fijo) });
  var imagen = parte(raiz, 'foto');
  if (imagen) gsap.set(imagen, { scale: 1.14 });
}

function montarPasillo(raiz) {
  var pasillo = parte(raiz, 'corridor');
  var pista = parte(raiz, 'track');
  if (!pasillo || !pista) return;

  var distancia = function () {
    return Math.max(0, pista.scrollWidth - pasillo.clientWidth);
  };
  if (distancia() < 40) return;

  var avance = gsap.to(pista, {
    x: function () { return -distancia(); },
    ease: 'none',
    scrollTrigger: {
      trigger: pasillo,
      start: 'top top',
      end: function () { return '+=' + distancia(); },
      pin: true,
      scrub: 0.6,
      invalidateOnRefresh: true,
      anticipatePin: 1
    }
  });
  pista._avance = avance.scrollTrigger;
}

// Coloca el pasillo con esa pieza en el centro: en ancho lo mueve el scroll
// de la pagina; en movil, el suyo propio
export function traerPieza(li) {
  var pista = li.parentElement;
  var centro = li.offsetLeft + li.offsetWidth / 2;
  var avance = pista._avance;
  if (avance && avance.pin) {
    var recorrido = Math.min(avance.end - avance.start, Math.max(0, centro - window.innerWidth / 2));
    window.scrollTo({ top: avance.start + recorrido, behavior: 'instant' });
    // sin el arrastre suave: la pieza ya tiene que estar en su sitio
    ScrollTrigger.update();
    var suave = avance.getTween();
    if (suave) suave.progress(1);
  } else {
    pista.scrollTo({ left: centro - pista.clientWidth / 2, behavior: 'instant' });
  }
}

function montarRevelados(raiz) {
  raiz.querySelectorAll('[data-reveal]').forEach(function (el) {
    gsap.from(el, {
      opacity: 0,
      y: 28,
      duration: 0.9,
      ease: 'expo.out',
      scrollTrigger: { trigger: el, start: 'top 86%', once: true }
    });
  });

  raiz.querySelectorAll('[data-reveal-group]').forEach(function (grupo) {
    var hijos = grupo.children;
    if (!hijos.length) return;
    gsap.from(hijos, {
      opacity: 0,
      y: 20,
      duration: 0.7,
      ease: 'expo.out',
      stagger: 0.04,
      scrollTrigger: { trigger: grupo, start: 'top 88%', once: true }
    });
  });
}

export function montarExposicion(raiz) {
  var mm = gsap.matchMedia();

  var condiciones = {
    movimiento: '(prefers-reduced-motion: no-preference)',
    ancho: '(min-width: 900px)'
  };

  mm.add(
    condiciones,
    function (contexto) {
      if (!contexto.conditions.movimiento) return;

      raiz.classList.add('is-animated');
      if (contexto.conditions.ancho) raiz.classList.add('is-wide');
      if (!completa) prepararEntrada(raiz);

      return function () {
        raiz.classList.remove('is-animated', 'is-wide');
      };
    }
  );

  // el resto de la ficha llega despues de la obra
  var completa = false;
  function completar() {
    if (completa) return;
    completa = true;
    mm.add(condiciones, function (contexto) {
      if (!contexto.conditions.movimiento) return;

      montarEntrada(raiz);

      // En ancho el pasillo lo mueve el scroll de la pagina: la pista deja de
      // desplazarse por si sola y no necesita parada de teclado
      var pista = parte(raiz, 'track');
      if (contexto.conditions.ancho) {
        if (pista) pista.removeAttribute('tabindex');
        montarPasillo(raiz);
      }
      montarRevelados(raiz);

      return function () {
        if (pista) pista.setAttribute('tabindex', '0');
      };
    });
    ScrollTrigger.refresh();
  }

  return {
    completar: completar,
    refrescar: function () { ScrollTrigger.refresh(); },
    desmontar: function () { mm.revert(); }
  };
}
