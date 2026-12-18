// La sala de proyeccion de la Home: el trailer empieza a pantalla
// completa y, al bajar, retrocede a su sitio en la pared mientras otros
// dos trailers entran por los lados. Mismo vocabulario que la ficha (marco
// que se cierra desde los bordes), otra coreografia.
// - Todo va ligado al scroll nativo (scrub), sin secuestrarlo.
// - Solo en pantallas anchas y sin "reducir movimiento"; si no, el CSS
//   deja el trailer a pantalla completa y los demas en una fila debajo.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { escalaParaCubrir } from '../GameDetail/exposicion.js';

gsap.registerPlugin(ScrollTrigger);

function parte(raiz, nombre) {
  var selector = '[data-sala="' + nombre + '"]';
  return raiz.matches(selector) ? raiz : raiz.querySelector(selector);
}

function partes(raiz, nombre) {
  return Array.prototype.slice.call(raiz.querySelectorAll('[data-sala="' + nombre + '"]'));
}

// distancia para que una pantalla lateral empiece fuera del encuadre
function fueraDelEncuadre(pantalla, fijo, lado) {
  if (lado < 0) return -(pantalla.offsetLeft + pantalla.offsetWidth + 40);
  return fijo.clientWidth - pantalla.offsetLeft + 40;
}

function montarPared(raiz) {
  var escenario = parte(raiz, 'stage');
  var fijo = parte(raiz, 'pin');
  var principal = parte(raiz, 'main');
  if (!escenario || !fijo || !principal) return;

  var izquierda = parte(raiz, 'left');
  var derecha = parte(raiz, 'right');
  var marcos = partes(raiz, 'frame');
  var cartelas = partes(raiz, 'label');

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

  tl.fromTo(principal, { scale: function () { return escalaParaCubrir(principal, fijo); } }, { scale: 1, duration: 1 }, 0);
  tl.fromTo(parte(raiz, 'shade'), { opacity: 1 }, { opacity: 0, duration: 0.45 }, 0);
  tl.fromTo(parte(raiz, 'intro'), { opacity: 1, y: 0 }, { opacity: 0, y: -48, duration: 0.3 }, 0.04);
  tl.fromTo(parte(raiz, 'cue'), { opacity: 1 }, { opacity: 0, duration: 0.08 }, 0);

  if (izquierda) {
    tl.fromTo(izquierda, { x: function () { return fueraDelEncuadre(izquierda, fijo, -1); } }, { x: 0, duration: 0.6, ease: 'power2.out' }, 0.32);
  }
  if (derecha) {
    tl.fromTo(derecha, { x: function () { return fueraDelEncuadre(derecha, fijo, 1); } }, { x: 0, duration: 0.6, ease: 'power2.out' }, 0.38);
  }

  if (marcos.length) {
    tl.fromTo(marcos, { opacity: 0, '--hm-frame': 0 }, { opacity: 1, duration: 0.3, ease: 'power1.out' }, 0.4);
    tl.to(marcos, { '--hm-frame': 1, duration: 0.5, ease: 'power2.out' }, 0.4);
  }
  tl.fromTo(parte(raiz, 'light'), { opacity: 0 }, { opacity: 1, duration: 0.4 }, 0.6);
  if (cartelas.length) {
    tl.fromTo(cartelas, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.2, stagger: 0.04 }, 0.8);
  }
  // un tramo quieto con la pared ya montada
  tl.to({}, { duration: 0.2 });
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
}

export function montarProyeccion(raiz) {
  var mm = gsap.matchMedia();

  mm.add(
    {
      movimiento: '(prefers-reduced-motion: no-preference)',
      ancho: '(min-width: 1000px)'
    },
    function (contexto) {
      if (!contexto.conditions.movimiento) return;
      // los revelados viven en el resto de la pagina, fuera de la sala
      montarRevelados(raiz.closest('.hm') || raiz);
      if (!contexto.conditions.ancho) return;

      raiz.classList.add('is-wall');
      montarPared(raiz);

      return function () {
        raiz.classList.remove('is-wall');
      };
    }
  );

  return {
    refrescar: function () { ScrollTrigger.refresh(); },
    desmontar: function () { mm.revert(); }
  };
}
