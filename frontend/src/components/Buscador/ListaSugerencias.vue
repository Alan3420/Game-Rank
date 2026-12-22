<template>
  <Transition :css="false" @enter="entrar" @leave="salir">
    <div v-if="visible" ref="marco" class="sug" :class="['sug--' + variante, { 'is-animando': animando }]" :style="caja">
      <div ref="dentro" class="sug__dentro">
        <span class="sug__franja" :class="{ 'is-quieta': franja.quieta }" :style="estiloFranja" aria-hidden="true"></span>
        <TransitionGroup :id="idLista" tag="ul" name="sug" class="sug__lista" role="listbox" :aria-label="etiqueta">
          <li v-for="(juego, i) in resultados" :id="idLista + '-' + i" :key="juego.id" role="option" class="sug__opt"
            :class="{ 'is-active': i === activo }" :aria-selected="i === activo" :style="{ '--i': escalon(i) }"
            @mousedown.prevent @mousemove="$emit('activar', i)" @click="$emit('elegir', juego)">
            <GameImage :src="juego.imge_url" variant="thumb" alt="" width="84" height="56" image-class="sug__thumb" />
            <span class="sug__name"><template v-for="(p, k) in partes(juego.name)" :key="k"><span v-if="p.hit" class="sug__hit">{{ p.t }}</span><template v-else>{{ p.t }}</template></template></span>
            <span class="sug__year">{{ juego.release_date ? juego.release_date.slice(0, 4) : '' }}</span>
            <i class="pi pi-arrow-right sug__ir" aria-hidden="true"></i>
          </li>
          <li v-if="pie" :id="idLista + '-' + resultados.length" key="__pie" role="option" class="sug__pie"
            :class="{ 'is-active': activo === resultados.length }" :aria-selected="activo === resultados.length"
            :style="{ '--i': escalon(resultados.length) }"
            @mousedown.prevent @mousemove="$emit('activar', resultados.length)" @click="$emit('pie')">
            <i class="pi pi-search" aria-hidden="true"></i>
            <span class="sug__pie-texto">{{ pie }}</span>
          </li>
        </TransitionGroup>
        <p v-if="vacio" class="sug__vacio">{{ textoVacio }}</p>
        <p v-if="fallo" class="sug__vacio sug__fallo">
          <i class="pi pi-exclamation-circle" aria-hidden="true"></i>{{ textoFallo }}
        </p>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { ref, reactive, computed, watch, nextTick, onBeforeUnmount } from 'vue';
import GameImage from '../Image/GameImage.vue';
import { SALE } from '../../utils/movimiento.js';

// Lista de sugerencias de juegos (opciones de un combobox). La pinta quien la
// usa: la cabecera la integra en su franja en el movil y la deja flotar en
// escritorio; el comparador y el reto la dejan flotar bajo su campo.
//   - las filas entran escalonadas la primera vez; despues las que siguen se
//     quedan, las nuevas aparecen y las que sobran se apagan
//   - el panel cambia de alto con suavidad cuando cambia el numero de filas
//   - una franja de laton se desliza hasta la opcion activa (raton o flechas)
//   - lo escrito se subraya en laton dentro de cada nombre
const props = defineProps({
  visible: { type: Boolean, default: false },
  resultados: { type: Array, default: () => [] },
  consulta: { type: String, default: '' },
  activo: { type: Number, default: -1 },
  idLista: { type: String, required: true },
  etiqueta: { type: String, default: '' },
  vacio: { type: Boolean, default: false },
  textoVacio: { type: String, default: '' },
  fallo: { type: Boolean, default: false },
  textoFallo: { type: String, default: '' },
  pie: { type: String, default: '' },
  variante: { type: String, default: 'flotante' },
  // flotante: ancho minimo aunque el campo sea mas estrecho; se desplaza lo
  // justo para no salirse de la pantalla
  minAncho: { type: Number, default: 0 },
});
defineEmits(['elegir', 'activar', 'pie']);

const marco = ref(null);
const dentro = ref(null);
const animando = ref(false);
const franja = reactive({ y: 0, h: 0, visible: false, quieta: true });
const caja = ref(null);

function medirCaja() {
  if (props.variante !== 'flotante' || !props.minAncho || !marco.value) { caja.value = null; return; }
  const campo = marco.value.parentElement.getBoundingClientRect();
  const margen = 16;
  const vw = document.documentElement.clientWidth;
  const ancho = Math.max(campo.width, Math.min(props.minAncho, vw - margen * 2));
  if (ancho <= campo.width) { caja.value = null; return; }
  let izquierda = 0;
  if (campo.left + ancho > vw - margen) izquierda = vw - margen - ancho - campo.left;
  if (campo.left + izquierda < margen) izquierda = margen - campo.left;
  caja.value = { left: izquierda + 'px', right: 'auto', width: ancho + 'px' };
}
let escalonar = true;

const reducido = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── lo escrito, resaltado (sin distinguir mayusculas ni tildes) ──
function plano(c) {
  return c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function partes(nombre) {
  const q = Array.from(props.consulta.trim()).map(plano).join('');
  const letras = Array.from(nombre || '');
  if (!q) return [{ t: nombre, hit: false }];
  const base = letras.map(plano);
  const unido = base.join('');
  const pos = unido.indexOf(q);
  if (pos < 0 || unido.length !== letras.length) return [{ t: nombre, hit: false }];
  return [
    { t: letras.slice(0, pos).join(''), hit: false },
    { t: letras.slice(pos, pos + q.length).join(''), hit: true },
    { t: letras.slice(pos + q.length).join(''), hit: false },
  ].filter((p) => p.t);
}

// ── escalonado: solo la primera tanda que llena la lista ──
watch(() => props.resultados, (nuevos, viejos) => {
  escalonar = !viejos || viejos.length === 0;
});

// con veinte filas el escalonado se corta en la octava: lo de abajo ya no se ve
function escalon(i) {
  return escalonar ? Math.min(i, 8) : 0;
}

// ── la franja de la opcion activa ──
const estiloFranja = computed(() => ({
  transform: 'translateY(' + franja.y + 'px)',
  height: franja.h + 'px',
  opacity: franja.visible ? 1 : 0,
}));

function colocarFranja() {
  const caja = dentro.value;
  const el = caja && props.activo >= 0 ? caja.querySelector('#' + CSS.escape(props.idLista + '-' + props.activo)) : null;
  if (!el) { franja.visible = false; return; }
  // "ver todos" va pegado al pie del panel y se marca solo
  if (props.pie && props.activo === props.resultados.length) {
    franja.visible = false;
    const m = marco.value;
    if (m) m.scrollTop = m.scrollHeight;
    return;
  }
  const lista = el.parentElement;
  const y = lista.offsetTop + el.offsetTop;
  // si aparece de la nada se coloca en su sitio sin deslizarse
  const aparece = !franja.visible;
  franja.quieta = aparece;
  franja.y = y;
  franja.h = el.offsetHeight;
  franja.visible = true;
  if (aparece) requestAnimationFrame(() => { franja.quieta = false; });
  // la activa siempre a la vista dentro del panel, sin mover la pagina
  const m = marco.value;
  if (m && m.scrollHeight > m.clientHeight) {
    const pie = caja.querySelector('.sug__pie');
    const tapa = pie ? pie.offsetHeight : 0;
    if (y < m.scrollTop) m.scrollTop = y;
    else if (y + el.offsetHeight > m.scrollTop + m.clientHeight - tapa) m.scrollTop = y + el.offsetHeight - m.clientHeight + tapa;
  }
}

watch(() => [props.activo, props.resultados, props.pie, props.visible], () => nextTick(colocarFranja), { flush: 'post' });

// ── el alto del panel sigue a su contenido ──
let entrando = false;
let observador = null;
let altoVisto = 0;
let animacionAlto = null;

watch(dentro, (el) => {
  if (observador) { observador.disconnect(); observador = null; }
  if (!el || !('ResizeObserver' in window)) return;
  altoVisto = el.offsetHeight;
  observador = new ResizeObserver(() => {
    const alto = el.offsetHeight;
    if (alto === altoVisto || !marco.value) return;
    altoVisto = alto;
    colocarFranja();
    if (reducido() || entrando) return;
    const m = marco.value;
    const desde = m.getBoundingClientRect().height;
    if (animacionAlto) animacionAlto.cancel();
    const hasta = m.offsetHeight;
    if (Math.abs(hasta - desde) < 1) return;
    animando.value = true;
    animacionAlto = m.animate([{ height: desde + 'px' }, { height: hasta + 'px' }], { duration: 260, easing: SALE });
    animacionAlto.onfinish = () => { animando.value = false; animacionAlto = null; };
  });
  observador.observe(el);
}, { flush: 'post' });

onBeforeUnmount(() => { if (observador) observador.disconnect(); });

// ── abrir y cerrar el panel ──

function entrar(el, hecho) {
  escalonar = true;
  medirCaja();
  if (reducido()) {
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120 }).onfinish = hecho;
    return;
  }
  entrando = true;
  const fin = () => { entrando = false; hecho(); };
  if (props.variante === 'integrada') {
    const alto = el.offsetHeight;
    el.animate([{ height: '0px', opacity: 0 }, { height: alto + 'px', opacity: 1 }], { duration: 280, easing: SALE }).onfinish = fin;
  } else {
    el.animate([
      { opacity: 0, transform: 'translateY(-6px) scale(0.985)' },
      { opacity: 1, transform: 'none' },
    ], { duration: 220, easing: SALE }).onfinish = fin;
  }
}

function salir(el, hecho) {
  if (animacionAlto) animacionAlto.cancel();
  if (reducido()) {
    el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 100 }).onfinish = hecho;
    return;
  }
  if (props.variante === 'integrada') {
    el.animate([{ height: el.offsetHeight + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 180, easing: 'ease-in' }).onfinish = hecho;
  } else {
    el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-3px)' }], { duration: 130, easing: 'ease-in' }).onfinish = hecho;
  }
}
</script>

<style scoped>
/* hasta veinte filas: el panel se desplaza por dentro sin arrastrar la pagina */
.sug {
  box-sizing: border-box;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--gd-rule-strong) transparent;
}

.sug.is-animando {
  overflow-y: hidden;
}

.sug--flotante {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  right: 0;
  z-index: 30;
  border: 1px solid var(--gd-rule-strong);
  border-radius: 2px;
  background: var(--gd-face);
  box-shadow: 0 24px 48px -24px rgb(0 0 0 / 0.55);
  transform-origin: top;
  max-height: min(470px, calc(100dvh - 140px));
  --sug-fondo: var(--gd-face);
}

/* en la franja del buscador movil: forma parte de ella y se desplaza dentro */
.sug--integrada {
  position: relative;
  margin-top: 6px;
  max-height: min(460px, calc(100dvh - var(--sh-head, 61px) - 96px));
  border-top: 1px solid var(--gd-rule);
  --sug-fondo: var(--gd-ground);
}

.sug--integrada .sug__dentro {
  padding: 6px 0 0;
}

.sug__dentro {
  position: relative;
  padding: 6px;
}

.sug__lista {
  position: relative;
  z-index: 1;
  margin: 0;
  padding: 0;
  list-style: none;
}

.sug__franja {
  position: absolute;
  top: 0;
  left: 6px;
  right: 6px;
  z-index: 0;
  border-radius: 2px;
  background: color-mix(in srgb, var(--gd-brass) 13%, transparent);
  box-shadow: inset 2px 0 0 var(--gd-brass);
  pointer-events: none;
  transition: transform 200ms var(--gd-ease), height 200ms var(--gd-ease), opacity var(--gd-t-estado) ease;
}

.sug--integrada .sug__franja {
  left: 0;
  right: 0;
}

.sug__franja.is-quieta {
  transition: opacity var(--gd-t-estado) ease;
}

.sug__opt {
  display: grid;
  grid-template-columns: 56px minmax(0, 1fr) auto 14px;
  align-items: center;
  gap: 12px;
  min-height: 48px;
  padding: 6px 8px;
  border-radius: 2px;
  color: var(--gd-ink-2);
  cursor: pointer;
  transition: color var(--gd-t-estado) ease;
}

.sug__opt.is-active {
  color: var(--gd-ink);
}

.sug__opt :deep(.sug__thumb) {
  display: block;
  width: 56px;
  height: 36px;
  object-fit: cover;
  border: 1px solid var(--gd-rule);
  transition: border-color var(--gd-t-estado) ease;
}

.sug__opt.is-active :deep(.sug__thumb) {
  border-color: color-mix(in srgb, var(--gd-brass) 60%, transparent);
}

/* hasta dos lineas: "The Legend of Zelda: …" necesita ver el final */
.sug__name {
  display: -webkit-box;
  overflow: hidden;
  font-weight: 600;
  line-height: 1.3;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

.sug__hit {
  color: var(--gd-ink);
  text-decoration: underline;
  text-decoration-color: var(--gd-brass);
  text-decoration-thickness: 1px;
  text-underline-offset: 4px;
}

.sug__year {
  font-size: 0.875rem;
  color: var(--gd-ink-3);
  font-variant-numeric: tabular-nums;
}

.sug__ir {
  font-size: 0.75rem;
  color: var(--gd-brass);
  opacity: 0;
  transform: translateX(-4px);
  transition: opacity var(--gd-t-estado) ease, transform var(--gd-t-estado) var(--gd-ease);
}

.sug__opt.is-active .sug__ir {
  opacity: 1;
  transform: none;
}

.sug__pie {
  position: sticky;
  bottom: 0;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  margin-top: 4px;
  padding: 0 8px;
  border-top: 1px solid var(--gd-rule);
  background: var(--sug-fondo);
  font-size: 0.9375rem;
  color: var(--gd-ink-2);
  cursor: pointer;
  transition: color var(--gd-t-estado) ease;
}

.sug__pie .pi {
  font-size: 0.8125rem;
  color: var(--gd-ink-3);
}

.sug__pie.is-active {
  color: var(--gd-ink);
  background: linear-gradient(color-mix(in srgb, var(--gd-brass) 13%, transparent), color-mix(in srgb, var(--gd-brass) 13%, transparent)), var(--sug-fondo);
  box-shadow: inset 2px 0 0 var(--gd-brass);
}

.sug__pie-texto {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sug__vacio {
  margin: 0;
  padding: 12px 8px;
  font-size: 0.9375rem;
  color: var(--gd-ink-3);
}

.sug__fallo {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--gd-ink-2);
}

.sug__fallo .pi {
  color: var(--gd-brass);
}

/* filas: entran desde 6px mas abajo, escalonadas solo en la primera tanda */
.sug-enter-from {
  opacity: 0;
  transform: translateY(6px);
}

.sug-enter-active {
  transition: opacity 200ms ease, transform 280ms var(--gd-ease);
  transition-delay: calc(var(--i, 0) * 32ms);
}

.sug-leave-active {
  position: absolute;
  left: 0;
  right: 0;
  transition: opacity var(--gd-t-salida) ease;
}

.sug-leave-to {
  opacity: 0;
}

.sug-move {
  transition: transform 260ms var(--gd-ease);
}

@media (max-width: 420px) {
  .sug__opt {
    grid-template-columns: 48px minmax(0, 1fr) auto;
    gap: 10px;
  }

  .sug__opt :deep(.sug__thumb) {
    width: 48px;
    height: 32px;
  }

  .sug__ir {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .sug-enter-from {
    transform: none;
  }

  .sug-enter-active {
    transition: opacity 120ms ease;
    transition-delay: 0ms;
  }

  .sug-move,
  .sug__franja,
  .sug__ir {
    transition: none;
  }
}
</style>
