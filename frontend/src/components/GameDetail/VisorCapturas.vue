<template>
  <!-- La captura se descuelga del pasillo y llena la pantalla con la sala a
       oscuras. El paso de una a otra es scroll nativo; arrastrarla arriba o
       abajo la devuelve a su sitio. -->
  <dialog ref="visor" class="vc cw-scope" :class="{ 'is-puesta': puesta && !arrastrada, 'is-cerca': cerca }" :aria-label="$t('ficha.visor.titulo')"
    @cancel.prevent="cerrar" @keydown="teclado" @wheel="frenar" @click="pulsar">
    <div ref="sala" class="vc__sala" aria-hidden="true"></div>

    <ul ref="pista" class="vc__pista" tabindex="-1" @scroll.passive="alDesplazar"
      @pointerdown="agarrar" @pointermove="arrastrar" @pointerup="soltar" @pointercancel="cancelarArrastre">
      <li v-for="(obra, i) in obras" :key="obra.url" class="vc__hueco" :aria-hidden="i !== indice">
        <img v-if="vistas.has(i)" class="vc__obra" :src="obra.url" :alt="obra.alt" draggable="false" decoding="sync"
          @load="medirProporcion" />
      </li>
    </ul>

    <p class="sr-only" aria-live="polite">{{ abierto ? $t('ficha.medios.capturaN', { n: indice + 1, total: obras.length }) : '' }}</p>

    <button ref="botonCerrar" type="button" class="vc__btn vc__cerrar" :aria-label="$t('ficha.visor.cerrar')" @click.stop="cerrar">
      <i aria-hidden="true" class="pi pi-times"></i>
    </button>
    <div v-if="obras.length > 1" class="vc__pie" @click.stop>
      <button type="button" class="vc__btn" :aria-label="$t('ficha.visor.anterior')" :disabled="indice === 0" @click="ir(-1)">
        <i aria-hidden="true" class="pi pi-arrow-left"></i>
      </button>
      <p class="vc__cuenta" aria-hidden="true">
        <span class="vc__n">{{ dos(indice + 1) }}</span>
        <span class="vc__filete"><i :style="{ transform: `scaleX(${(indice + 1) / obras.length})` }"></i></span>
        <span>{{ dos(obras.length) }}</span>
      </p>
      <button type="button" class="vc__btn" :aria-label="$t('ficha.visor.siguiente')" :disabled="indice === obras.length - 1" @click="ir(1)">
        <i aria-hidden="true" class="pi pi-arrow-right"></i>
      </button>
    </div>
  </dialog>
</template>

<script setup>
import { cerrarConAtras } from '../../utils/atras.js';
import { nextTick, onBeforeUnmount, ref } from 'vue';
import { VIAJE } from '../../utils/movimiento.js';

const props = defineProps({
  obras: { type: Array, required: true },
  // i -> la imagen colgada en el pasillo
  origen: { type: Function, required: true }
});
const emit = defineEmits(['cambia']);

const CERCA = 2.4;

const visor = ref(null);
const sala = ref(null);
const pista = ref(null);
const botonCerrar = ref(null);
const abierto = ref(false);
const puesta = ref(false);
const cerca = ref(false);
const arrastrada = ref(false);
const indice = ref(0);
const vistas = ref(new Set());
let cerrando = false;
let destino = 0;
// la captura en la que esta parado el pasillo de detras
let colocada = 0;
let asienta = 0;
let hueco = null;
let gesto = null;
let toque = null;
let vuelo = null;
let penumbra = null;

const dos = (n) => String(n).padStart(2, '0');
const quieto = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const obraEn = (i) => pista.value && pista.value.children[i] && pista.value.children[i].querySelector('img');

function medirProporcion(e) {
  const img = e.target;
  if (img.naturalWidth) img.style.setProperty('--proporcion', img.naturalWidth / img.naturalHeight);
}

// la que se esta viendo y sus vecinas; el resto no se descarga
function preparar(i) {
  [i, i - 1, i + 1].forEach((n) => { if (n >= 0 && n < props.obras.length) vistas.value.add(n); });
}

// el sitio de la que esta fuera se ve vacio en la pared
function vaciar(img) {
  if (hueco === img) return;
  if (hueco) hueco.style.visibility = '';
  hueco = img || null;
  if (hueco) hueco.style.visibility = 'hidden';
}

// de una caja en pantalla al sitio que ocupa la obra en el visor
function hacia(caja, sitio) {
  const escala = Math.max(caja.width / sitio.width, caja.height / sitio.height);
  const x = caja.left + caja.width / 2 - sitio.left - sitio.width / 2;
  const y = caja.top + caja.height / 2 - sitio.top - sitio.height / 2;
  return `translate(${x}px, ${y}px) scale(${escala})`;
}

function oscurecer(hasta, dura) {
  const desde = getComputedStyle(sala.value).opacity;
  if (penumbra) penumbra.cancel();
  penumbra = sala.value.animate([{ opacity: desde }, { opacity: hasta }], { duration: dura, easing: 'ease-out', fill: 'forwards' });
}

async function abrir(i) {
  if (abierto.value) return;
  abierto.value = true;
  cerrando = false;
  indice.value = destino = colocada = i;
  vistas.value = new Set([i]);
  await nextTick();
  if (!visor.value) return;
  const colgada = props.origen(i);
  const caja = colgada && colgada.getBoundingClientRect();
  visor.value.showModal();
  botonCerrar.value.focus({ preventScroll: true });
  pista.value.scrollLeft = i * pista.value.clientWidth;

  const obra = obraEn(i);
  if (colgada && colgada.naturalWidth) obra.style.setProperty('--proporcion', colgada.naturalWidth / colgada.naturalHeight);
  if (quieto() || !caja) {
    sala.value.style.opacity = 1;
  } else {
    // ya esta descargada en la pared: solo hay que esperar a que se pinte
    obra.style.opacity = 0;
    await Promise.race([obra.decode().catch(() => {}), new Promise((r) => setTimeout(r, 160))]);
    if (!visor.value || cerrando) return;
    obra.style.opacity = '';
    oscurecer(1, 420);
    vuelo = obra.animate([{ transform: hacia(caja, obra.getBoundingClientRect()) }, { transform: 'none' }],
      { duration: 560, easing: VIAJE });
  }
  vaciar(colgada);
  puesta.value = true;
  preparar(i);
}

cerrarConAtras(() => abierto.value, () => cerrar());

function cerrar() {
  if (!abierto.value || cerrando) return;
  cerrando = true;
  puesta.value = false;
  clearTimeout(asienta);
  const i = indice.value;
  colocar(i);
  const colgada = props.origen(i);
  const obra = obraEn(i);
  if (!obra || !colgada || quieto()) { terminar(i); return; }

  // sale de donde este: a mitad de la subida, arrastrada o ampliada
  const desde = obra.getBoundingClientRect();
  if (vuelo) vuelo.cancel();
  obra.style.transition = 'none';
  obra.style.translate = obra.style.scale = '';
  cerca.value = false;
  const sitio = obra.getBoundingClientRect();
  vaciar(colgada);
  const meta = colgada.getBoundingClientRect();
  oscurecer(0, 380);

  const seVe = meta.bottom > 0 && meta.top < window.innerHeight && meta.right > 0 && meta.left < window.innerWidth;
  if (!seVe) {
    vuelo = obra.animate([{ transform: hacia(desde, sitio), opacity: 1 }, { transform: hacia(desde, sitio), opacity: 0 }], { duration: 240, fill: 'forwards' });
    vuelo.onfinish = () => terminar(i);
    return;
  }
  vuelo = obra.animate([{ transform: hacia(desde, sitio) }, { transform: hacia(meta, sitio) }], { duration: 440, easing: VIAJE, fill: 'forwards' });
  vuelo.onfinish = () => terminar(i);

  // si entretanto se hace scroll, la obra sigue a su marco
  (function seguir() {
    if (!cerrando || !obra.isConnected) return;
    const ahora = colgada.getBoundingClientRect();
    obra.style.translate = `${ahora.left - meta.left}px ${ahora.top - meta.top}px`;
    requestAnimationFrame(seguir);
  })();
}

function terminar(i) {
  vaciar(null);
  visor.value.close();
  const boton = props.origen(i) && props.origen(i).closest('button');
  if (boton) boton.focus({ preventScroll: true });
  [vuelo, penumbra].forEach((a) => { if (a) { a.onfinish = null; a.cancel(); } });
  vuelo = penumbra = null;
  sala.value.style.opacity = '';
  cerrando = false;
  abierto.value = false;
  vistas.value = new Set();
}

function ir(paso) {
  const n = Math.min(props.obras.length - 1, Math.max(0, destino + paso));
  if (n === destino || cerrando) return;
  alejar();
  destino = n;
  preparar(n);
  pista.value.scrollTo({ left: n * pista.value.clientWidth, behavior: quieto() ? 'instant' : 'smooth' });
}

function colocar(i) {
  if (i === colocada) return;
  colocada = i;
  emit('cambia', i);
}

function alDesplazar() {
  if (!abierto.value || cerrando) return;
  const n = Math.round(pista.value.scrollLeft / pista.value.clientWidth);
  if (n !== indice.value && n >= 0 && n < props.obras.length) {
    indice.value = n;
    preparar(n);
  }
  // al pararse, el pasillo de detras se coloca donde va esta captura
  clearTimeout(asienta);
  asienta = setTimeout(() => {
    destino = indice.value;
    colocar(destino);
    vaciar(props.origen(destino));
  }, 140);
}

function teclado(e) {
  const pasos = { ArrowLeft: -1, ArrowRight: 1, Home: -Infinity, End: Infinity };
  if (e.key in pasos) { e.preventDefault(); ir(pasos[e.key]); }
  else if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown'].includes(e.key) || (e.key === ' ' && e.target.tagName !== 'BUTTON')) e.preventDefault();
}

// la pagina de detras no se mueve mientras se mira; al volver, si
function frenar(e) {
  if (!cerrando && !e.ctrlKey && Math.abs(e.deltaY) >= Math.abs(e.deltaX)) e.preventDefault();
}

// con raton, un clic en cualquier parte la devuelve a la pared
function pulsar(e) {
  if (e.pointerType === 'mouse' || !e.target.closest('.vc__obra')) {
    if (!cerca.value) cerrar();
  }
}

// ── con el dedo: de lado pasa el navegador; arriba o abajo, se devuelve ──
function agarrar(e) {
  if (e.pointerType === 'mouse' || cerrando) return;
  if (gesto) { cancelarArrastre(); return; }
  const obra = obraEn(indice.value);
  if (!obra) return;
  const t = getComputedStyle(obra).translate.split(' ').map(parseFloat);
  gesto = { id: e.pointerId, x: e.clientX, y: e.clientY, cuando: e.timeStamp, obra, x0: t[0] || 0, y0: t[1] || 0, sujeta: false, v: 0, uy: e.clientY, ut: e.timeStamp };
}

function arrastrar(e) {
  if (!gesto || e.pointerId !== gesto.id) return;
  const g = gesto;
  const dx = e.clientX - g.x;
  const dy = e.clientY - g.y;
  if (!g.sujeta) {
    if (Math.hypot(dx, dy) < 8) return;
    if (!cerca.value && Math.abs(dx) > Math.abs(dy)) { gesto = null; return; }
    g.sujeta = true;
    pista.value.setPointerCapture(e.pointerId);
    g.obra.style.transition = 'none';
  }
  if (e.timeStamp > g.ut) g.v = (e.clientY - g.uy) / (e.timeStamp - g.ut);
  g.uy = e.clientY;
  g.ut = e.timeStamp;
  if (cerca.value) {
    const [x, y] = limitar(g.obra, g.x0 + dx, g.y0 + dy);
    g.obra.style.translate = `${x}px ${y}px`;
    return;
  }
  arrastrada.value = true;
  const lejos = Math.abs(dy);
  g.obra.style.translate = `${dx}px ${dy}px`;
  g.obra.style.scale = String(1 - Math.min(0.25, lejos / 1400));
  if (penumbra) { penumbra.cancel(); penumbra = null; }
  sala.value.style.opacity = String(Math.max(0.25, 1 - lejos / 520));
}

function soltar(e) {
  if (!gesto || e.pointerId !== gesto.id) return;
  const g = gesto;
  gesto = null;
  arrastrada.value = false;
  if (!g.sujeta) { alTocar(e, g); return; }
  if (cerca.value) { g.obra.style.transition = ''; return; }
  const dy = e.clientY - g.y;
  if (Math.abs(dy) > 110 || (Math.abs(g.v) > 0.5 && Math.sign(g.v) === Math.sign(dy))) cerrar();
  else reponer(g.obra);
}

function cancelarArrastre() {
  if (gesto && gesto.sujeta && !cerca.value) reponer(gesto.obra);
  arrastrada.value = false;
  gesto = null;
}

function reponer(obra) {
  obra.style.transition = '';
  obra.style.translate = obra.style.scale = '';
  oscurecer(1, 240);
}

// dos toques acercan la obra a ese punto; otros dos la alejan
function alTocar(e, g) {
  const seguido = toque && e.timeStamp - toque.cuando < 320 && Math.hypot(e.clientX - toque.x, e.clientY - toque.y) < 40;
  toque = seguido ? null : { cuando: e.timeStamp, x: e.clientX, y: e.clientY };
  if (!seguido || !e.target.closest('.vc__obra')) return;
  if (cerca.value) { alejar(); return; }
  const c = g.obra.getBoundingClientRect();
  cerca.value = true;
  g.obra.style.scale = String(CERCA);
  const [x, y] = limitar(g.obra, (c.left + c.width / 2 - e.clientX) * (CERCA - 1), (c.top + c.height / 2 - e.clientY) * (CERCA - 1));
  g.obra.style.translate = `${x}px ${y}px`;
}

function limitar(obra, x, y) {
  const mx = Math.max(0, (obra.offsetWidth * CERCA - window.innerWidth) / 2);
  const my = Math.max(0, (obra.offsetHeight * CERCA - window.innerHeight) / 2);
  return [Math.min(mx, Math.max(-mx, x)), Math.min(my, Math.max(-my, y))];
}

function alejar() {
  if (!cerca.value) return;
  cerca.value = false;
  const obra = obraEn(indice.value);
  if (obra) obra.style.translate = obra.style.scale = obra.style.transition = '';
}

onBeforeUnmount(() => {
  cerrando = false;
  clearTimeout(asienta);
  vaciar(null);
});

defineExpose({ abrir });
</script>

<style scoped>
.vc {
  --vc-tinta: #EDE7DD;
  --vc-pie: 76px;
  position: fixed;
  inset: 0;
  width: 100vw;
  max-width: none;
  height: 100dvh;
  max-height: none;
  margin: 0;
  padding: 0;
  border: 0;
  overflow: hidden;
  background: none;
  color: var(--vc-tinta);
}

.vc::backdrop {
  background: none;
}

.vc__sala {
  position: absolute;
  inset: 0;
  background: #0B0907;
  opacity: 0;
}

.vc__pista {
  position: absolute;
  inset: 0;
  display: flex;
  margin: 0;
  padding: 0;
  list-style: none;
  overflow-x: auto;
  overflow-y: hidden;
  overscroll-behavior: contain;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
  touch-action: pan-x pinch-zoom;
  outline: none;
}

.vc__pista::-webkit-scrollbar {
  display: none;
}

.is-cerca .vc__pista {
  overflow: hidden;
  touch-action: none;
}

.vc__hueco {
  flex: 0 0 100%;
  box-sizing: border-box;
  display: grid;
  place-items: center;
  height: 100%;
  padding: var(--vc-pie) clamp(0px, 5vw, 80px);
  scroll-snap-align: center;
  scroll-snap-stop: always;
}

.vc__obra {
  --proporcion: 1.7778;
  display: block;
  width: min(100%, calc((100dvh - var(--vc-pie) * 2) * var(--proporcion)));
  height: auto;
  aspect-ratio: var(--proporcion);
  object-fit: cover;
  background: #15120F;
  transition: translate 320ms var(--gd-ease), scale 320ms var(--gd-ease);
  user-select: none;
  -webkit-touch-callout: none;
}

.vc__btn {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 1px solid rgba(237, 231, 221, 0.28);
  border-radius: 50%;
  background: #0B0907;
  color: inherit;
  cursor: pointer;
  transition: border-color var(--gd-t-estado) ease, opacity var(--gd-t-estado) ease;
}

.vc__btn:disabled {
  opacity: 0.35;
  cursor: default;
}

.vc__btn:focus-visible {
  outline: 2px solid #C9A466;
  outline-offset: 2px;
}

.vc__cerrar {
  position: absolute;
  top: calc(16px + env(safe-area-inset-top));
  right: 16px;
}

.vc__pie {
  position: absolute;
  bottom: calc(16px + env(safe-area-inset-bottom));
  left: 50%;
  display: flex;
  align-items: center;
  gap: 18px;
  translate: -50% 0;
}

.vc__cuenta {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 0;
  font-size: 0.8125rem;
  letter-spacing: 0.06em;
  color: rgba(237, 231, 221, 0.68);
  font-variant-numeric: tabular-nums lining-nums;
}

.vc__n {
  font-family: var(--gd-font-display);
  font-size: 1.5rem;
  line-height: 1;
  letter-spacing: 0;
  color: var(--vc-tinta);
}

.vc__filete {
  width: clamp(72px, 14vw, 160px);
  height: 1px;
  background: rgba(237, 231, 221, 0.28);
}

.vc__filete i {
  display: block;
  height: 1px;
  background: #C9A466;
  transform-origin: left;
  transition: transform 420ms var(--gd-ease);
}

/* los mandos llegan cuando la obra ya esta puesta y se van los primeros */
.vc__cerrar,
.vc__pie {
  opacity: 0;
  transition: opacity 140ms ease;
}

.is-puesta .vc__cerrar,
.is-puesta .vc__pie {
  opacity: 1;
  transition: opacity 320ms ease 300ms;
}

@media (hover: hover) and (pointer: fine) {
  .vc__obra {
    cursor: zoom-out;
  }

  .vc__btn:not(:disabled):hover {
    border-color: var(--vc-tinta);
  }
}

/* en el telefono, de borde a borde */
@media (max-width: 760px) {
  .vc__hueco {
    padding-inline: 0;
  }
}

/* telefono tumbado: la altura es para la captura */
@media (max-height: 480px) {
  .vc {
    --vc-pie: 0px;
  }

  .vc__pie {
    border-radius: 24px;
    background: #0B0907;
  }
}

@media (prefers-reduced-motion: reduce) {
  .vc__obra,
  .vc__filete i,
  .vc__cerrar,
  .vc__pie,
  .is-puesta .vc__cerrar,
  .is-puesta .vc__pie {
    transition: none;
  }
}
</style>
