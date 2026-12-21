// Pasar de una pagina a otra es pasar de sala: la nueva sale de la penumbra
// en un instante. Solo opacidad y solo al entrar: no hace esperar, y no mueve
// nada que este fijo ni cambia lo que mide el scroll.
export function prepararSalas(router) {
  let gestoNativo = false;
  let anterior = null;

  // iOS ya anima su gesto de volver
  window.addEventListener('popstate', (e) => { gestoNativo = !!e.hasUAVisualTransition; });

  router.afterEach((to, from, fallo) => {
    const nativo = gestoNativo;
    gestoNativo = false;
    // la primera carga y los filtros o pestañas de una misma pagina no cuentan
    if (fallo || nativo || !from.matched.length || to.path === from.path) return;
    // la caratula ya esta haciendo el viaje
    if (document.documentElement.classList.contains('obra-viaja')) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const sala = document.getElementById('contenido');
    if (!sala || !sala.animate) return;
    if (anterior) anterior.cancel();
    anterior = sala.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
  });
}
