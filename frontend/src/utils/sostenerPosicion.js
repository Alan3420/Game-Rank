// Al volver atras los datos llegan despues de la pagina: la posicion guardada
// todavia no existe o se desplaza cuando aparece lo de encima. Se insiste en
// ella mientras la pagina cambia de alto, hasta que el usuario toca algo
const GESTOS = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
const QUIETA = 900;
const TOPE = 10000;

let soltar = null;

export function soltarPosicion() {
  if (soltar) soltar();
}

export function sostenerPosicion(top) {
  soltarPosicion();
  if (!top || !('ResizeObserver' in window)) return;
  let quieta = null;
  const ir = () => {
    if (Math.abs(window.scrollY - top) > 1) window.scrollTo({ top, behavior: 'instant' });
  };
  const observador = new ResizeObserver(() => {
    ir();
    // solo se da por buena cuando la pagina ya llega hasta ahi y no se mueve
    clearTimeout(quieta);
    if (document.documentElement.scrollHeight - window.innerHeight >= top - 1) quieta = setTimeout(soltarPosicion, QUIETA);
  });
  const tope = setTimeout(soltarPosicion, TOPE);
  soltar = () => {
    soltar = null;
    observador.disconnect();
    clearTimeout(quieta);
    clearTimeout(tope);
    GESTOS.forEach((g) => window.removeEventListener(g, soltarPosicion, true));
  };
  GESTOS.forEach((g) => window.addEventListener(g, soltarPosicion, { capture: true, passive: true }));
  observador.observe(document.body);
}
