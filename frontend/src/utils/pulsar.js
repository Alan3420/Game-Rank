// Con el dedo, la obra que se toca cede un poco (al 98,5 %) y vuelve al
// soltarla: dice "te he oido" antes de que se abra la ficha. Solo al tacto, y
// tras 70 ms quieto: si el dedo arranca un scroll, el navegador cancela el
// puntero antes y la obra no llega a moverse. Va por WAAPI sobre `scale`, asi
// no pisa las transiciones ni los transform que cada vista ya tiene.
import { SALE } from './movimiento.js';

const CEDE = 0.985;
const ESPERA_MS = 70;
const BAJA_MS = 120;
const SUBE_MS = 160;

function escalaActual(el) {
  const s = getComputedStyle(el).scale;
  return s && s !== 'none' ? parseFloat(s) : 1;
}

export function pulsable(el) {
  let anim = null;
  let reloj = 0;
  let apretada = false;

  // siempre desde donde este: un toque a medio volver no salta
  function llevar(hasta, dura) {
    const desde = escalaActual(el);
    if (anim) anim.cancel();
    // desde el centro, aunque la obra tenga el origen en su clavo para colgarse
    anim = el.animate([{ scale: desde, transformOrigin: '50% 50%' }, { scale: hasta, transformOrigin: '50% 50%' }],
      { duration: dura, easing: SALE, fill: 'forwards' });
    if (hasta === 1) {
      const esta = anim;
      esta.onfinish = () => { esta.cancel(); if (anim === esta) anim = null; };
    }
  }

  function soltar() {
    clearTimeout(reloj);
    if (apretada) { apretada = false; llevar(1, SUBE_MS); }
  }

  function apretar(e) {
    if (e.pointerType !== 'touch' || !e.isPrimary) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    clearTimeout(reloj);
    reloj = setTimeout(() => { apretada = true; llevar(CEDE, BAJA_MS); }, ESPERA_MS);
  }

  el.addEventListener('pointerdown', apretar);
  el.addEventListener('pointerup', soltar);
  el.addEventListener('pointercancel', soltar);
  el.addEventListener('pointerleave', soltar);
  // un toque largo abre el menu del enlace: la obra vuelve a su sitio
  el.addEventListener('contextmenu', soltar);

  return function quitar() {
    clearTimeout(reloj);
    if (anim) anim.cancel();
    el.removeEventListener('pointerdown', apretar);
    el.removeEventListener('pointerup', soltar);
    el.removeEventListener('pointercancel', soltar);
    el.removeEventListener('pointerleave', soltar);
    el.removeEventListener('contextmenu', soltar);
  };
}
