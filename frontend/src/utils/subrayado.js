// v-subrayado: la raya de la pestaña elegida es una sola y se desliza de una
// a otra. La pinta el ::after de la lista con lo que se mide aqui
function medir(el) {
  const activa = el.querySelector('[aria-selected="true"], [aria-current="true"]');
  if (!activa) {
    el.style.setProperty('--raya-ancho', 0);
    return;
  }
  el.style.setProperty('--raya-x', activa.offsetLeft + 'px');
  el.style.setProperty('--raya-ancho', activa.offsetWidth);
  // la primera vez ya sale en su sitio
  if (!el._rayaLista) {
    el._rayaLista = true;
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('raya-lista')));
  }
}

export const subrayado = {
  mounted(el) {
    el.classList.add('con-raya');
    medir(el);
    // cambian de ancho al llegar la fuente o al estrecharse la ventana
    if ('ResizeObserver' in window) {
      el._raya = new ResizeObserver(() => medir(el));
      el._raya.observe(el);
      Array.from(el.children).forEach((hija) => el._raya.observe(hija));
    }
  },
  updated: medir,
  beforeUnmount(el) {
    if (el._raya) el._raya.disconnect();
  },
};
