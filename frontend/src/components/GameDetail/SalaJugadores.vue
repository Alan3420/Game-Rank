<template>
  <!-- Entre jugadores: lo que la comunidad de RAWG dice y hace con el juego.
       Cada panel cuenta su dato en una frase y lo dibuja en una barra; las
       barras se tienden al entrar en pantalla. -->
  <div ref="sala" class="gp" :class="{ 'is-visible': visible }">
    <div class="gp__grid" :style="{ '--n': paneles }" data-reveal-group>
      <!-- el veredicto -->
      <article v-if="veredicto" class="gp__panel" aria-labelledby="gp-verdict">
        <h3 id="gp-verdict" class="gp__claim">
          {{ fraseVeredicto }}
        </h3>
        <div class="gp__bar" role="img" :aria-label="descripcionVeredicto">
          <span v-for="(parte, i) in veredicto.breakdown" :key="parte.key" class="gp__seg"
            :class="'gp__seg--' + parte.key" :style="{ '--w': parte.percent, '--i': i }"></span>
        </div>
        <ul class="gp__legend" aria-hidden="true">
          <li v-for="parte in veredicto.breakdown" :key="parte.key">
            <span class="gp__dot" :class="'gp__seg--' + parte.key"></span>
            <span class="gp__key">{{ nombreVeredicto(parte.key) }}</span>
            <span class="gp__val">{{ $t('ficha.sala.porcentaje', { pct: redondear(parte.percent) }) }}</span>
          </li>
        </ul>
        <p class="gp__foot">{{ $t('ficha.sala.valoraciones', { n: veredicto.count }) }}</p>
      </article>

      <!-- que hacen con el -->
      <article v-if="jugadores" class="gp__panel" aria-labelledby="gp-players">
        <h3 id="gp-players" class="gp__claim">{{ fraseJugadores }}</h3>
        <div class="gp__bar" role="img" :aria-label="descripcionJugadores">
          <span v-for="(parte, i) in partesJugadores" :key="parte.key" class="gp__seg"
            :class="'gp__seg--' + parte.key" :style="{ '--w': parte.percent, '--i': i }"></span>
        </div>
        <ul class="gp__legend" aria-hidden="true">
          <li v-for="parte in partesJugadores" :key="parte.key">
            <StatusIcon v-if="parte.estado" :status="parte.estado" class="gp__icon" :class="'gp__ink--' + parte.key" />
            <i v-else class="pi pi-ban gp__icon gp__ink--dropped"></i>
            <span class="gp__key">{{ parte.label }}</span>
            <span class="gp__val">{{ formatear(parte.count) }}</span>
          </li>
        </ul>
        <p class="gp__foot">{{ $t('ficha.sala.biblioteca') }}</p>
      </article>

      <!-- lo que dura -->
      <article v-if="horas" class="gp__panel" aria-labelledby="gp-time">
        <h3 id="gp-time" class="gp__claim">{{ fraseHoras }}</h3>
        <div class="gp__ruler" role="img" :aria-label="$t('ficha.sala.mediaHoras', { n: formatear(horas) })">
          <span class="gp__ruler-fill" :style="{ '--w': posicionHoras }"></span>
          <span class="gp__ruler-mark" :style="{ '--w': posicionHoras }"></span>
        </div>
        <ol class="gp__ticks" aria-hidden="true">
          <li v-for="marca in MARCAS_HORAS" :key="marca.h" :style="{ '--w': marca.pos }">{{ marca.h === TOPE_HORAS ? $t('ficha.sala.marcaTope') : $t('ficha.sala.marca', { n: marca.h }) }}</li>
        </ol>
        <p v-if="tardes" class="gp__note">{{ tardes }}</p>
        <p class="gp__foot">{{ $t('ficha.sala.registran') }}</p>
      </article>
    </div>

    <!-- requisitos de PC -->
    <details v-if="requisitos" class="gp__req" data-reveal @toggle="alCambiarRequisitos">
      <summary class="gp__req-sum">
        <span>{{ $t('ficha.sala.requisitos') }}</span>
        <i aria-hidden="true" class="pi pi-chevron-down gp__req-chev"></i>
      </summary>
      <div class="gp__req-body">
        <div v-for="columna in columnasRequisitos" :key="columna.titulo" class="gp__req-col">
          <h4 class="gp__req-title">{{ columna.titulo }}</h4>
          <dl class="gp__req-list">
            <div v-for="(linea, i) in columna.lineas" :key="i" :class="{ 'is-plain': !linea.label }">
              <dt v-if="linea.label">{{ datoRawg('requisitos', linea.label) }}</dt>
              <dd>{{ linea.value }}</dd>
            </div>
          </dl>
        </div>
      </div>
    </details>
  </div>
</template>

<script setup>
import { computed, ref, onMounted, onBeforeUnmount } from 'vue';
import StatusIcon from '../CardWorld/StatusIcon.vue';
import { t, numero, datoRawg } from '../../i18n';

const props = defineProps({
  game: { type: Object, required: true }
});
const emit = defineEmits(['cambia-altura']);

// abrir los requisitos mueve lo que va debajo: la exposicion recalcula
// sus puntos cuando el despliegue ha terminado
var esperaAltura = 0;
function alCambiarRequisitos() {
  clearTimeout(esperaAltura);
  esperaAltura = setTimeout(function () { emit('cambia-altura'); }, 560);
}

function nombreVeredicto(clave) {
  return t('ficha.sala.veredicto.' + clave);
}

// la regla de horas: lineal hasta 100 h, lo que pase va al final
const TOPE_HORAS = 100;
const MARCAS_HORAS = [0, 25, 50, 75, 100].map(function (h) {
  return { h: h, pos: h / TOPE_HORAS * 100 };
});

const sala = ref(null);
const visible = ref(false);
var vigia = null;

const veredicto = computed(function () { return props.game.verdict || null; });
const jugadores = computed(function () { return props.game.players || null; });
const horas = computed(function () { return props.game.playtime || null; });
const requisitos = computed(function () {
  var r = props.game.pc_requirements;
  return r && ((r.minimum && r.minimum.length) || (r.recommended && r.recommended.length)) ? r : null;
});

const paneles = computed(function () {
  return [veredicto.value, jugadores.value, horas.value].filter(Boolean).length || 1;
});

function formatear(n) {
  return numero(n);
}

function redondear(p) {
  return Math.round(p);
}

const principal = computed(function () {
  if (!veredicto.value) return null;
  return veredicto.value.breakdown.reduce(function (a, b) { return b.percent > a.percent ? b : a; });
});

const fraseVeredicto = computed(function () {
  var p = principal.value;
  if (!p) return '';
  var nombre = p.key === 'skip' ? t('ficha.sala.saltalo') : nombreVeredicto(p.key);
  return t('ficha.sala.fraseVeredicto', { nombre: nombre, pct: redondear(p.percent) });
});

const descripcionVeredicto = computed(function () {
  if (!veredicto.value) return '';
  return veredicto.value.breakdown.map(function (p) {
    return nombreVeredicto(p.key) + ' ' + t('ficha.sala.porcentaje', { pct: redondear(p.percent) });
  }).join(', ');
});

const partesJugadores = computed(function () {
  var j = jugadores.value;
  if (!j) return [];
  var partes = [
    { key: 'completed', estado: 'completado', label: t('ficha.sala.terminado'), count: j.beaten },
    { key: 'playing', estado: 'jugando', label: t('ficha.sala.jugando'), count: j.playing },
    { key: 'pending', estado: 'pendiente', label: t('ficha.sala.esperando'), count: j.pending },
    { key: 'dropped', estado: null, label: t('ficha.sala.dejado'), count: j.dropped }
  ];
  var total = partes.reduce(function (s, p) { return s + p.count; }, 0) || 1;
  return partes.map(function (p) {
    return Object.assign({}, p, { percent: p.count * 100 / total });
  });
});

const fraseJugadores = computed(function () {
  var j = jugadores.value;
  if (!j) return '';
  if (j.finish_rate !== null && j.finish_rate !== undefined) {
    return t('ficha.sala.terminan', { pct: j.finish_rate });
  }
  return t('ficha.sala.ahora', { n: j.playing });
});

const descripcionJugadores = computed(function () {
  return partesJugadores.value.map(function (p) {
    return p.label + ' ' + formatear(p.count);
  }).join(', ');
});

const fraseHoras = computed(function () {
  var h = horas.value;
  if (!h) return '';
  return t('ficha.sala.horas', { n: h });
});

// la misma cifra a escala de una persona: tardes de dos horas
const tardes = computed(function () {
  var h = horas.value;
  if (!h || h < 4) return '';
  return t('ficha.sala.tardes', { n: Math.round(h / 2) });
});

const posicionHoras = computed(function () {
  return Math.min(horas.value || 0, TOPE_HORAS) / TOPE_HORAS * 100;
});

const columnasRequisitos = computed(function () {
  var r = requisitos.value;
  if (!r) return [];
  var columnas = [];
  if (r.minimum && r.minimum.length) columnas.push({ titulo: t('ficha.sala.minimos'), lineas: r.minimum });
  if (r.recommended && r.recommended.length) columnas.push({ titulo: t('ficha.sala.recomendados'), lineas: r.recommended });
  return columnas;
});

onMounted(function () {
  if (!sala.value) return;
  if (!('IntersectionObserver' in window)) {
    visible.value = true;
    return;
  }
  vigia = new IntersectionObserver(function (entradas) {
    if (entradas.some(function (e) { return e.isIntersecting; })) {
      visible.value = true;
      vigia.disconnect();
    }
  }, { rootMargin: '0px 0px -18% 0px' });
  vigia.observe(sala.value);
});

onBeforeUnmount(function () {
  clearTimeout(esperaAltura);
  if (vigia) vigia.disconnect();
});
</script>

<style scoped>
.gp__grid {
  display: grid;
  grid-template-columns: repeat(var(--n), minmax(0, 1fr));
  border-top: 1px solid var(--gd-rule);
}

.gp__panel {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 28px clamp(20px, 2.6vw, 40px) 30px 0;
}

.gp__panel + .gp__panel {
  padding-left: clamp(20px, 2.6vw, 40px);
  border-left: 1px solid var(--gd-rule);
}

.gp__claim {
  margin: 0;
  max-width: 18ch;
  min-height: 2.3em;
  font-family: var(--gd-font-display);
  font-size: clamp(1.5rem, 2.1vw, 1.875rem);
  font-weight: 400;
  line-height: 1.15;
  letter-spacing: -0.01em;
  color: var(--gd-ink);
  text-wrap: balance;
}

/* ── barras: segmentos separados por un filo del fondo ── */
.gp__bar {
  display: flex;
  gap: 2px;
  height: 10px;
}

.gp__seg {
  flex: var(--w) 0 0;
  min-width: 2px;
  transform: scaleX(0);
  transform-origin: left center;
  transition: transform 1.1s var(--gd-ease) calc(0.12s + var(--i) * 0.09s);
}

.gp.is-visible .gp__seg {
  transform: none;
}

.gp__seg--exceptional { background: var(--gd-brass); }
.gp__seg--recommended { background: color-mix(in srgb, var(--gd-brass) 62%, var(--gd-ground)); }
.gp__seg--meh { background: color-mix(in srgb, var(--gd-ink-3) 55%, var(--gd-ground)); }
.gp__seg--skip { background: var(--gd-danger); }

.gp__seg--completed { background: var(--gd-completed); }
.gp__seg--playing { background: var(--gd-playing); }
.gp__seg--pending { background: var(--gd-pending); }
.gp__seg--dropped { background: color-mix(in srgb, var(--gd-ink-3) 55%, var(--gd-ground)); }

.gp__ink--completed { color: var(--gd-completed); }
.gp__ink--playing { color: var(--gd-playing); }
.gp__ink--pending { color: var(--gd-pending); }
.gp__ink--dropped { color: var(--gd-ink-3); }

.gp__legend {
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 0.875rem;
}

.gp__legend li {
  display: grid;
  grid-template-columns: 16px 1fr auto;
  align-items: center;
  gap: 10px;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--gd-rule);
}

.gp__dot {
  width: 8px;
  height: 8px;
}

.gp__icon {
  width: 16px;
  height: 16px;
  font-size: 0.875rem;
  text-align: center;
}

.gp__key {
  color: var(--gd-ink-2);
}

.gp__val {
  color: var(--gd-ink);
  font-variant-numeric: tabular-nums;
}

.gp__note {
  margin: 0;
  max-width: 30ch;
  font-size: 0.9375rem;
  line-height: 1.5;
  color: var(--gd-ink-2);
}

.gp__foot {
  margin: auto 0 0;
  font-size: 0.8125rem;
  color: var(--gd-ink-3);
}

/* ── la regla de horas ── */
.gp__ruler {
  position: relative;
  height: 10px;
  /* marcas cada 5 h sobre la linea base */
  background:
    linear-gradient(var(--gd-rule-strong), var(--gd-rule-strong)) left bottom / 100% 1px no-repeat,
    repeating-linear-gradient(to right, var(--gd-rule-strong) 0 1px, transparent 1px 5%) left bottom / 100% 5px no-repeat;
}

.gp__ruler-fill {
  position: absolute;
  left: 0;
  bottom: 0;
  width: calc(var(--w) * 1%);
  height: 3px;
  background: var(--gd-brass);
  transform: scaleX(0);
  transform-origin: left center;
  transition: transform 1.3s var(--gd-ease) 0.2s;
}

.gp__ruler-mark {
  position: absolute;
  left: calc(var(--w) * 1%);
  bottom: 0;
  width: 2px;
  height: 18px;
  margin-left: -1px;
  background: var(--gd-brass);
  opacity: 0;
  transform: translateY(4px);
  transition: opacity 0.4s ease-out 1.1s, transform 0.6s var(--gd-ease) 1.1s;
}

.gp.is-visible .gp__ruler-fill {
  transform: none;
}

.gp.is-visible .gp__ruler-mark {
  opacity: 1;
  transform: none;
}

.gp__ticks {
  position: relative;
  height: 1.2em;
  margin: -6px 0 0;
  padding: 0;
  list-style: none;
  font-size: 0.75rem;
  color: var(--gd-ink-3);
  font-variant-numeric: tabular-nums;
}

.gp__ticks li {
  position: absolute;
  left: calc(var(--w) * 1%);
  transform: translateX(-50%);
  white-space: nowrap;
}

.gp__ticks li:first-child {
  transform: none;
}

.gp__ticks li:last-child {
  transform: translateX(-100%);
}

/* ── requisitos de PC ── */
.gp__req {
  margin-top: 8px;
  border-top: 1px solid var(--gd-rule);
  border-bottom: 1px solid var(--gd-rule);
  interpolate-size: allow-keywords;
}

.gp__req::details-content {
  height: 0;
  overflow: hidden;
  transition: height 0.5s var(--gd-ease), content-visibility 0.5s allow-discrete;
}

.gp__req[open]::details-content {
  height: auto;
}

.gp__req-sum {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 64px;
  font-family: var(--gd-font-display);
  font-size: 1.375rem;
  color: var(--gd-ink);
  cursor: pointer;
  list-style: none;
}

.gp__req-sum::-webkit-details-marker {
  display: none;
}

.gp__req-sum:focus-visible {
  outline: 2px solid var(--gd-brass);
  outline-offset: 4px;
}

.gp__req-chev {
  font-size: 0.875rem;
  color: var(--gd-ink-3);
  transition: transform 0.4s var(--gd-ease);
}

.gp__req[open] .gp__req-chev {
  transform: rotate(180deg);
}

.gp__req-body {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 24px clamp(24px, 4vw, 64px);
  padding: 4px 0 32px;
}

.gp__req-title {
  margin: 0 0 10px;
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--gd-brass);
}

.gp__req-list {
  display: grid;
  margin: 0;
}

.gp__req-list div {
  display: grid;
  grid-template-columns: minmax(92px, 30%) 1fr;
  gap: 16px;
  padding: 10px 0;
  border-top: 1px solid var(--gd-rule);
  font-size: 0.875rem;
  line-height: 1.5;
}

.gp__req-list div.is-plain {
  grid-template-columns: 1fr;
}

.gp__req-list dt {
  color: var(--gd-ink-3);
}

.gp__req-list dd {
  margin: 0;
  color: var(--gd-ink);
  overflow-wrap: anywhere;
}

@media (max-width: 900px) {
  .gp__grid {
    grid-template-columns: 1fr;
  }

  .gp__panel,
  .gp__panel + .gp__panel {
    padding: 28px 0;
    border-left: 0;
  }

  .gp__panel + .gp__panel {
    border-top: 1px solid var(--gd-rule);
  }

  .gp__claim {
    min-height: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .gp__seg,
  .gp__ruler-fill,
  .gp__ruler-mark,
  .gp__req-chev,
  .gp__req::details-content {
    transition: none;
  }

  .gp__seg,
  .gp__ruler-fill {
    transform: none;
  }

  .gp__ruler-mark {
    opacity: 1;
    transform: none;
  }
}
</style>
