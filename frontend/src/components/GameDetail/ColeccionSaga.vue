<template>
  <!-- La saga como coleccion: los juegos cuelgan de un rail en orden de
       salida. Lo que ya esta en la galeria se ve a color con su estado; lo
       que falta, apagado, con su boton para colgarlo; lo anunciado, al final. -->
  <div ref="raiz" class="gs" :class="{ 'is-visible': visible, 'is-completa': completa && !porEncender }">
    <div class="gs__head">
      <p class="gs__claim">{{ frase }}</p>
      <ol v-if="!invitado" class="gs__tally" aria-hidden="true">
        <li v-for="entrada in publicadas" :key="entrada.id" class="gs__tick"
          :class="entrada.enGaleria ? 'gs__tick--' + (entrada.estado || 'sin') : ''"></li>
      </ol>
      <p class="gs__meta">
        <span v-if="siguiente && !invitado">
          {{ $t('ficha.coleccion.siguiente') }}
          <router-link :to="'/game/' + siguiente.id" class="gs__meta-link">{{ siguiente.name }}</router-link><template v-if="siguiente.anio"> · {{ siguiente.anio }}</template>
        </span>
        <span v-if="anunciadas">{{ $t('ficha.coleccion.porSalir', { n: anunciadas }) }}</span>
      </p>
    </div>

    <div class="gs__wall-wrap" :class="{ 'has-before': haciaAtras, 'has-after': haciaDelante }">
      <div ref="muro" class="gs__wall" tabindex="0" role="region" :aria-label="$t('ficha.coleccion.muro')"
        @scroll.passive="medirDesplazamiento">
        <ol class="gs__line">
          <li v-for="(entrada, i) in entradas" :key="entrada.id" class="gs__entry" :style="{ '--i': i }"
            :class="{ 'is-here': entrada.actual, 'is-owned': entrada.enGaleria || invitado, 'is-coming': entrada.pendienteDeSalir }"
            :data-actual="entrada.actual ? '' : null" :data-juego="entrada.id" :data-marca="publicadas.indexOf(entrada)">
            <span class="gs__when">{{ entrada.cuando }}</span>
            <span class="gs__hook" aria-hidden="true"></span>

            <div class="gs__piece">
              <div v-cuelga="entrada.id" class="gs__cuelga">
                <component :is="entrada.actual ? 'span' : 'router-link'" :to="entrada.actual ? null : '/game/' + entrada.id"
                  class="gs__frame" :tabindex="entrada.actual ? null : -1" aria-hidden="true">
                  <GameImage v-if="entrada.imge_url" :src="entrada.imge_url" variant="crop" alt="" width="320" height="200" />
                  <i v-else class="pi pi-image"></i>
                </component>
              </div>

              <p class="gs__name">
                <span v-if="entrada.actual" aria-current="page">{{ entrada.name }}</span>
                <router-link v-else :to="'/game/' + entrada.id">{{ entrada.name }}</router-link>
              </p>

              <p class="gs__state">
                <template v-if="entrada.actual">
                  <span class="gs__here">{{ $t('ficha.coleccion.aqui') }}</span>
                </template>
                <template v-else-if="entrada.pendienteDeSalir">{{ $t('ficha.coleccion.noSalido') }}</template>
                <template v-else-if="entrada.enGaleria">
                  <StatusIcon v-if="entrada.estado" :status="entrada.estado" class="gs__icon" :class="'gs__ink--' + entrada.estado" />
                  <i v-else aria-hidden="true" class="pi pi-heart-fill gs__icon gs__ink--sin"></i>
                  {{ entrada.estado ? STATUS_META[entrada.estado].label : $t('ficha.coleccion.enGaleria') }}
                </template>
                <template v-else-if="!invitado">{{ $t('ficha.coleccion.fuera') }}</template>
              </p>

              <!-- lo que falta se cuelga desde aqui; quitarlo se hace en su ficha -->
              <button v-if="!invitado && !entrada.actual && !entrada.pendienteDeSalir && !entrada.enGaleria" type="button" class="gs__hang"
                :aria-label="$t('ficha.coleccion.anadirA', { nombre: entrada.name })"
                :disabled="ocupado === entrada.id" @click="alternar(entrada)">
                <i aria-hidden="true" :class="ocupado === entrada.id ? 'pi pi-spin pi-spinner' : 'pi pi-plus'"></i>
                {{ $t('ficha.coleccion.anadir') }}
              </button>
            </div>
          </li>
        </ol>
      </div>

      <button v-show="haciaAtras" type="button" class="gs__nav gs__nav--prev" :aria-label="$t('ficha.coleccion.antes')" @click="mover(-1)">
        <i aria-hidden="true" class="pi pi-arrow-left"></i>
      </button>
      <button v-show="haciaDelante" type="button" class="gs__nav gs__nav--next" :aria-label="$t('ficha.coleccion.despues')" @click="mover(1)">
        <i aria-hidden="true" class="pi pi-arrow-right"></i>
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch, onMounted, onBeforeUnmount, nextTick } from 'vue';
import GameImage from '../Image/GameImage.vue';
import StatusIcon from '../CardWorld/StatusIcon.vue';
import { STATUS_META } from '../../utils/statusMeta.js';
import { t, numero } from '../../i18n';
import { recienColgado } from '../../utils/colgar.js';
import { encenderRail } from '../../utils/railSaga.js';

const props = defineProps({
  // el juego de la ficha, que RAWG no incluye en su propia saga
  juego: { type: Object, required: true },
  saga: { type: Array, required: true },
  // id -> estado (o null si esta en la galeria sin estado)
  estados: { type: Map, required: true },
  enGaleria: { type: Boolean, default: false },
  // sin cuenta no hay galeria con la que comparar: solo se cuelga la saga
  invitado: { type: Boolean, default: false },
  estadoActual: { type: String, default: null }
});
const emit = defineEmits(['alternar']);

const raiz = ref(null);
const muro = ref(null);
const visible = ref(false);
const haciaAtras = ref(false);
const haciaDelante = ref(false);
const ocupado = ref(null);
var vigia = null;

function anioDe(fecha) {
  return fecha ? String(fecha).slice(0, 4) : '';
}

const entradas = computed(function () {
  var lista = props.saga.map(function (j) {
    var pendiente = !j.release_date || j.tba || new Date(j.release_date) > new Date();
    var dentro = props.estados.has(j.id);
    return {
      id: j.id,
      name: j.name,
      imge_url: j.imge_url,
      release_date: j.release_date,
      actual: false,
      pendienteDeSalir: pendiente,
      enGaleria: dentro,
      estado: dentro ? props.estados.get(j.id) : null,
      cuando: j.tba ? t('ficha.coleccion.anunciado') : (j.release_date ? anioDe(j.release_date) : t('ficha.coleccion.sinFecha'))
    };
  });

  var actual = {
    id: props.juego.id,
    name: props.juego.name,
    imge_url: props.juego.imge_url,
    release_date: props.juego.release_date,
    actual: true,
    pendienteDeSalir: !props.juego.release_date,
    enGaleria: props.enGaleria,
    estado: props.enGaleria ? props.estadoActual : null,
    cuando: props.juego.release_date ? anioDe(props.juego.release_date) : t('ficha.coleccion.sinFecha')
  };

  // el juego de la ficha entra en su sitio por fecha
  var hueco = lista.findIndex(function (e) {
    if (!actual.release_date) return false;
    return !e.release_date || e.release_date > actual.release_date;
  });
  if (hueco === -1) lista.push(actual);
  else lista.splice(hueco, 0, actual);
  return lista;
});

const publicadas = computed(function () {
  return entradas.value.filter(function (e) { return !e.pendienteDeSalir; });
});

const anunciadas = computed(function () {
  return entradas.value.length - publicadas.value.length;
});

const frase = computed(function () {
  var total = publicadas.value.length;
  var tengo = publicadas.value.filter(function (e) { return e.enGaleria; }).length;
  if (props.invitado) return t('ficha.coleccion.invitado', { n: total });
  if (tengo === 0) return t('ficha.coleccion.ninguno', { n: total });
  if (tengo === total) return t('ficha.coleccion.todos');
  return t('ficha.coleccion.algunos', { tengo: numero(tengo), total: numero(total) });
});

const completa = computed(function () {
  return !props.invitado && publicadas.value.length > 1
    && publicadas.value.every(function (e) { return e.enGaleria; });
});

// la luz sale cuando el marco del ultimo ya se ha cerrado
const TRAS_COLGAR = 620;
const porEncender = ref(false);
var aviso = null;
var espera = 0;
var apagar = null;

function dejarLuz() {
  clearTimeout(espera);
  if (aviso) aviso.disconnect();
  if (apagar) apagar();
  aviso = null;
  apagar = null;
  porEncender.value = false;
}

// solo al completarla con el ultimo juego; si ya lo estaba no hay nada que
// celebrar
watch(completa, function (ahora) {
  dejarLuz();
  if (!ahora || !raiz.value) return;
  var id = recienColgado(1500);
  var suya = entradas.value.some(function (e) { return String(e.id) === id; });
  if (!suya || !raiz.value.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // al completarla sobran el siguiente y el boton: que la pagina no salte
  raiz.value.querySelectorAll('.gs__meta, .gs__line').forEach(function (el) {
    el.style.minHeight = el.offsetHeight + 'px';
  });
  porEncender.value = true;

  // se puede completar desde la barra de la ficha con la saga fuera de la
  // vista: espera a que se llegue a ella
  aviso = new IntersectionObserver(function (vistas) {
    if (!vistas.some(function (v) { return v.isIntersecting; })) return;
    aviso.disconnect();
    espera = setTimeout(function () {
      apagar = encenderRail(raiz.value, id, function () { porEncender.value = false; });
    }, TRAS_COLGAR);
  }, { threshold: 0.35 });
  aviso.observe(raiz.value);
});

// lo primero que falta, en orden de salida
const siguiente = computed(function () {
  var falta = publicadas.value.find(function (e) { return !e.enGaleria && !e.actual; });
  return falta ? { id: falta.id, name: falta.name, anio: anioDe(falta.release_date) } : null;
});

async function alternar(entrada) {
  if (ocupado.value) return;
  ocupado.value = entrada.id;
  try {
    await emit('alternar', entrada.id);
  } finally {
    // el padre actualiza el mapa de estados al terminar
    setTimeout(function () { ocupado.value = null; }, 250);
  }
}

function medirDesplazamiento() {
  var m = muro.value;
  if (!m) return;
  haciaAtras.value = m.scrollLeft > 4;
  haciaDelante.value = m.scrollLeft + m.clientWidth < m.scrollWidth - 4;
}

function mover(sentido) {
  var m = muro.value;
  if (!m) return;
  var sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  m.scrollBy({ left: sentido * m.clientWidth * 0.8, behavior: sinMovimiento ? 'auto' : 'smooth' });
}

// al llegar, el juego de la ficha queda a la vista
function centrarActual() {
  var m = muro.value;
  if (!m) return;
  var actual = m.querySelector('[data-actual]');
  if (actual) {
    var objetivo = actual.offsetLeft - (m.clientWidth - actual.offsetWidth) / 2;
    m.scrollLeft = Math.max(0, objetivo);
  }
  medirDesplazamiento();
}

onMounted(async function () {
  await nextTick();
  centrarActual();
  window.addEventListener('resize', medirDesplazamiento);
  if (!('IntersectionObserver' in window) || !raiz.value) {
    visible.value = true;
    return;
  }
  vigia = new IntersectionObserver(function (entradasVistas) {
    if (entradasVistas.some(function (e) { return e.isIntersecting; })) {
      visible.value = true;
      vigia.disconnect();
    }
  }, { rootMargin: '0px 0px -15% 0px' });
  vigia.observe(raiz.value);
});

onBeforeUnmount(function () {
  window.removeEventListener('resize', medirDesplazamiento);
  dejarLuz();
  if (vigia) vigia.disconnect();
});
</script>

<style scoped>
.gs__head {
  display: grid;
  gap: 14px;
  margin-bottom: clamp(32px, 4vw, 52px);
}

.gs__claim {
  margin: 0;
  font-family: var(--gd-font-display);
  font-size: clamp(1.5rem, 2.1vw, 1.875rem);
  line-height: 1.15;
  letter-spacing: -0.01em;
  color: var(--gd-ink);
}

/* una marca por juego publicado, en orden: a color lo que esta en la galeria */
.gs__tally {
  display: flex;
  gap: 3px;
  max-width: 520px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.gs__tick {
  flex: 1;
  height: 6px;
  background: var(--gd-rule);
}

.gs__tick--completado { background: var(--gd-completed); }
.gs__tick--jugando { background: var(--gd-playing); }
.gs__tick--pendiente { background: var(--gd-pending); }
.gs__tick--pausado { background: var(--gd-paused); }
.gs__tick--sin { background: var(--gd-brass); }

.gs__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 18px;
  margin: 0;
  font-size: 0.875rem;
  color: var(--gd-ink-3);
}

.gs__meta-link {
  color: var(--gd-ink);
  text-decoration: underline;
  text-decoration-color: var(--gd-rule-strong);
  text-underline-offset: 4px;
}

@media (hover: hover) and (pointer: fine) {
  .gs__meta-link:hover {
    text-decoration-color: var(--gd-brass);
  }
}

/* ── el muro: rail con los juegos colgados ── */
.gs__wall-wrap {
  position: relative;
}

.gs__wall {
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scroll-snap-type: x proximity;
  scrollbar-width: none;
  outline: none;
}

.gs__wall::-webkit-scrollbar {
  display: none;
}

.gs__wall:focus-visible {
  outline: 2px solid var(--gd-brass);
  outline-offset: 6px;
}

/* las orillas se funden cuando hay mas muro a ese lado */
.gs__wall-wrap.has-before .gs__wall {
  -webkit-mask-image: linear-gradient(to right, transparent, #000 72px);
  mask-image: linear-gradient(to right, transparent, #000 72px);
}

.gs__wall-wrap.has-after .gs__wall {
  -webkit-mask-image: linear-gradient(to left, transparent, #000 72px);
  mask-image: linear-gradient(to left, transparent, #000 72px);
}

.gs__wall-wrap.has-before.has-after .gs__wall {
  -webkit-mask-image: linear-gradient(to right, transparent, #000 72px, #000 calc(100% - 72px), transparent);
  mask-image: linear-gradient(to right, transparent, #000 72px, #000 calc(100% - 72px), transparent);
}

.gs__line {
  position: relative;
  display: flex;
  gap: clamp(20px, 2.6vw, 36px);
  width: max-content;
  min-width: 100%;
  margin: 0;
  padding: 0 0 8px;
  list-style: none;
}

/* el rail: se tiende de izquierda a derecha al entrar en pantalla */
.gs__line::before {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  top: 30px;
  height: 1px;
  background: var(--gd-brass);
  opacity: 0.7;
  transform: scaleX(0);
  transform-origin: left center;
  transition: transform 1.2s var(--gd-ease);
}

.gs.is-visible .gs__line::before {
  transform: none;
}

/* serie completa: el rail se queda encendido */
.gs.is-completa .gs__line::before {
  height: 2px;
  opacity: 1;
}

.gs__line :deep(.gs__luces) {
  --gs-calor: #C98A1E;
  --gs-calor-0: rgba(201, 138, 30, 0);
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 60px;
  overflow: hidden;
  pointer-events: none;
}

:root[data-theme="dark"] .gs__line :deep(.gs__luces) {
  --gs-calor: #FFE9BE;
  --gs-calor-0: rgba(255, 233, 190, 0);
}

.gs__line :deep(.gs__encendido) {
  position: absolute;
  top: 30px;
  left: 0;
  width: 100%;
  height: 2px;
  background: var(--gd-brass);
}

.gs__line :deep(.gs__chispa) {
  position: absolute;
  top: 28px;
  width: 6px;
  height: 6px;
  margin-left: -3px;
  border-radius: 50%;
  background: var(--gs-calor);
  box-shadow: 0 0 5px 1px var(--gs-calor), 0 0 20px 5px var(--gd-brass);
}

.gs__line :deep(.gs__chispa)::after {
  content: "";
  position: absolute;
  top: 2px;
  right: 3px;
  width: 110px;
  height: 2px;
  /* con color-mix o transparent el degradado congela la pagina la primera vez */
  background: linear-gradient(to right, var(--gs-calor-0), var(--gs-calor));
}

.gs__line :deep(.gs__chispa--izq)::after {
  right: auto;
  left: 3px;
  background: linear-gradient(to left, var(--gs-calor-0), var(--gs-calor));
}

.gs__entry {
  position: relative;
  display: flex;
  flex-direction: column;
  width: clamp(168px, 17vw, 216px);
  scroll-snap-align: start;
}

.gs__when {
  height: 22px;
  font-size: 0.8125rem;
  color: var(--gd-ink-3);
  font-variant-numeric: tabular-nums;
}

.is-here .gs__when {
  color: var(--gd-brass);
}

/* el nudo en el rail y el hilo del que cuelga el cuadro */
.gs__hook {
  position: relative;
  height: 26px;
}

.gs__hook::before {
  content: "";
  position: absolute;
  left: 22px;
  top: 5px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--gd-ground);
  border: 1px solid var(--gd-brass);
}

.gs__hook::after {
  content: "";
  position: absolute;
  left: 25px;
  top: 12px;
  bottom: 0;
  width: 1px;
  background: var(--gd-rule-strong);
}

.is-owned .gs__hook::before,
.is-here .gs__hook::before {
  background: var(--gd-brass);
}

/* el cuadro cuelga del hilo: se balancea un poco al colgarse */
.gs__piece {
  display: flex;
  flex-direction: column;
  gap: 8px;
  transform-origin: 25px 0;
  opacity: 0;
  transform: translateY(-8px) rotate(-2.5deg);
}

.gs.is-visible .gs__piece {
  animation: pared-colgar 760ms linear calc(0.35s + var(--i) * 0.06s) both;
}


.gs__cuelga {
  /* el muro recorta por los lados: el marco va sobre el borde del cuadro */
  --cuelga-separa: 0px;
  --cuelga-x: 25px;
  position: relative;
  transform-origin: 25px 0;
}

.gs__frame {
  position: relative;
  display: grid;
  place-items: center;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  border: 1px solid var(--gd-rule-strong);
  background: var(--gd-face);
  color: var(--gd-ink-3);
}

.gs__frame :deep(img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: filter 0.5s ease, opacity 0.5s ease, transform 0.8s var(--gd-ease);
}

/* lo que falta: el hueco en la pared, apagado hasta que se mira */
.gs__entry:not(.is-owned):not(.is-here) .gs__frame {
  border-style: dashed;
}

.gs__entry:not(.is-owned):not(.is-here) .gs__frame :deep(img) {
  filter: grayscale(1);
  opacity: 0.45;
}

.gs__entry:not(.is-owned):not(.is-here):focus-within .gs__frame :deep(img) {
  filter: none;
  opacity: 0.9;
}

@media (hover: hover) and (pointer: fine) {
  .gs__entry:not(.is-owned):not(.is-here):hover .gs__frame :deep(img) {
    filter: none;
    opacity: 0.9;
  }

  .gs__entry:hover .gs__frame :deep(img) {
    transform: scale(1.03);
  }
}

.is-here .gs__frame {
  border-color: var(--gd-brass);
  outline: 1px solid var(--gd-brass);
  outline-offset: 3px;
}

.is-coming .gs__frame :deep(img) {
  filter: grayscale(1) blur(1px);
  opacity: 0.3;
}

.gs__name {
  margin: 2px 0 0;
  font-size: 0.9375rem;
  font-weight: 500;
  line-height: 1.35;
  color: var(--gd-ink);
  text-wrap: balance;
}

.gs__name a {
  color: inherit;
  text-decoration: none;
}

@media (hover: hover) and (pointer: fine) {
  .gs__name a:hover {
    text-decoration: underline;
    text-decoration-color: var(--gd-brass);
    text-underline-offset: 4px;
  }
}

.gs__name a::after {
  /* toda la pieza lleva a la ficha, el boton queda por encima */
  content: "";
  position: absolute;
  inset: 0;
}

.gs__state {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  font-size: 0.8125rem;
  color: var(--gd-ink-3);
}

.gs__here {
  color: var(--gd-brass);
  font-weight: 500;
}

.gs__icon {
  width: 14px;
  height: 14px;
  font-size: 0.75rem;
}

.gs__ink--completado { color: var(--gd-completed); }
.gs__ink--jugando { color: var(--gd-playing); }
.gs__ink--pendiente { color: var(--gd-pending); }
.gs__ink--pausado { color: var(--gd-paused); }
.gs__ink--sin { color: var(--gd-brass); }

.gs__hang {
  position: relative;
  z-index: 1;
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 32px;
  margin-top: 2px;
  padding: 0 12px;
  border: 1px solid var(--gd-rule-strong);
  border-radius: 2px;
  background: transparent;
  color: var(--gd-ink);
  font: inherit;
  font-size: 0.8125rem;
  font-weight: 500;
  cursor: pointer;
  transition: border-color var(--gd-t-estado) ease, background-color var(--gd-t-estado) ease, color var(--gd-t-estado) ease;
}

.gs__hang i {
  font-size: 0.6875rem;
}

@media (hover: hover) and (pointer: fine) {
  .gs__hang:hover {
    border-color: var(--gd-ink);
  }
}

.gs__hang:focus-visible {
  outline: 2px solid var(--gd-brass);
  outline-offset: 2px;
}

.gs__hang:disabled {
  cursor: progress;
}

/* ── flechas ── */
.gs__nav {
  position: absolute;
  top: 74px;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border: 1px solid var(--gd-rule-strong);
  border-radius: 50%;
  background: var(--gd-ground);
  color: var(--gd-ink);
  cursor: pointer;
  transition: border-color var(--gd-t-estado) ease;
}

@media (hover: hover) and (pointer: fine) {
  .gs__nav:hover {
    border-color: var(--gd-ink);
  }
}

.gs__nav:focus-visible {
  outline: 2px solid var(--gd-brass);
  outline-offset: 2px;
}

.gs__nav--prev {
  left: -8px;
}

.gs__nav--next {
  right: -8px;
}

@media (hover: none) {
  .gs__nav {
    display: none !important;
  }
}

@media (prefers-reduced-motion: reduce) {
  .gs__line::before {
    transition: none;
    transform: none;
  }

  .gs__piece,
  .gs.is-visible .gs__piece {
    animation: none;
    opacity: 1;
    transform: none;
  }

  .gs__frame :deep(img) {
    transition: none;
  }
}
</style>
