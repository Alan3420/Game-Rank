<template>
  <section class="td" aria-labelledby="td-title">
    <header class="td-head">
      <div class="td-head__text">
        <h2 id="td-title" class="td-h2">{{ t('inicio.talDia.titulo') }}</h2>
        <p class="td-muted">{{ t('inicio.talDia.lema', { dia: nombreDelDia }) }}</p>
      </div>
      <div class="td-nav">
        <button v-if="!esHoy" type="button" class="td-today" @click="irAHoy">{{ t('inicio.talDia.volverHoy') }}</button>
        <button type="button" class="td-nav__btn" :aria-label="t('inicio.talDia.anterior', { dia: nombreDe(desplazar(-1)) })" @click="mover(-1)">
          <i aria-hidden="true" class="pi pi-arrow-left"></i>
        </button>
        <button type="button" class="td-nav__btn" :aria-label="t('inicio.talDia.siguiente', { dia: nombreDe(desplazar(1)) })" @click="mover(1)">
          <i aria-hidden="true" class="pi pi-arrow-right"></i>
        </button>
      </div>
    </header>

    <p class="sr-only" role="status" aria-live="polite">{{ anuncio }}</p>

    <div class="td-body">
      <!-- la hoja del calendario: al cambiar de dia se arranca hacia arriba -->
      <div class="td-pad" aria-hidden="true">
        <Transition :name="direccion > 0 ? 'td-arrancar' : 'td-volver'">
          <div :key="claveDia" class="td-leaf">
            <span class="td-leaf__month">{{ mesCorto }}</span>
            <span class="td-leaf__day">{{ fecha.getDate() }}</span>
            <span class="td-leaf__weekday">{{ diaSemana }}</span>
          </div>
        </Transition>
      </div>

      <div class="td-main" :aria-busy="cargando ? 'true' : 'false'">
        <div v-if="cargando" class="td-skel" aria-hidden="true">
          <Skeleton class="td-skel__art" radius="2px" />
          <Skeleton width="40%" height="1rem" radius="2px" />
          <Skeleton width="75%" height="2rem" radius="2px" />
        </div>

        <div v-else-if="error" class="td-error">
          <p class="td-muted">{{ t('inicio.talDia.sinLeer') }}</p>
          <button type="button" class="td-today" @click="cargar(true)">{{ t('inicio.talDia.reintentar') }}</button>
        </div>

        <p v-else-if="!destacado" class="td-muted td-none">{{ t('inicio.talDia.ninguno') }}</p>

        <router-link v-else v-obra="destacado" :to="'/game/' + destacado.id" class="td-feature" :key="'f' + claveDia">
          <span class="td-feature__art">
            <GameImage :src="destacado.imge_url" variant="crop" alt="" width="600" height="400" />
          </span>
          <span class="td-feature__text">
            <span class="td-feature__kicker">{{ hace(destacado) }}</span>
            <span class="td-feature__name">{{ destacado.name }}</span>
            <span class="td-feature__meta">
              <span v-if="destacado.metacritic" class="cw-mc" :class="claseMetacritic(destacado.metacritic)"><span class="sr-only">Metacritic </span>{{ destacado.metacritic }}</span>
              <span>{{ destacado.year }}</span>
            </span>
            <span v-if="datos && datos.total > 1" class="td-feature__count">{{ t('inicio.talDia.unoDe', { total: formato(datos.total), dia: nombreDelDia }) }}</span>
          </span>
        </router-link>
      </div>
    </div>

    <!-- el resto de años, del mas antiguo al mas reciente -->
    <ol v-if="!cargando && !error && resto.length" class="td-years" :key="'y' + claveDia">
      <li v-for="(e, i) in resto" :key="e.id" :style="{ '--i': i }">
        <router-link v-obra="e" :to="'/game/' + e.id" class="td-year">
          <span class="td-year__num">{{ e.year }}</span>
          <GameImage :src="e.imge_url" variant="thumb" alt="" width="84" height="56" image-class="td-year__thumb" />
          <span class="td-year__text">
            <span class="td-year__name">{{ e.name }}</span>
            <span class="td-year__ago">{{ haceCorto(e) }}</span>
          </span>
          <span v-if="e.metacritic" class="cw-mc" :class="claseMetacritic(e.metacritic)"><span class="sr-only">Metacritic </span>{{ e.metacritic }}</span>
        </router-link>
      </li>
    </ol>
  </section>
</template>

<script setup>
import { computed, ref, onMounted } from 'vue';
import Skeleton from '../Skeleton/Skeleton.vue';
import GameImage from '../Image/GameImage.vue';
import { claseMetacritic } from '../../utils/metacritic.js';
import { obtenerTalDia } from '../../services/talDia.js';
import { fechaISO } from './peticionesHome.js';
import { t, idioma, locale, numero } from '../../i18n/index.js';

// Sala "On this day" de la Home: lo que salio en este mismo dia de otros
// años, con una hoja de calendario que se arranca al cambiar de dia

// los años en palabras: en ingles abren la frase ("Twenty years ago"), en
// espanol van dentro ("Hoy hace veinte años")
const NUMEROS = {
  en: ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty'],
  es: ['', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez',
    'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte'],
};
const DECENAS = {
  en: { 30: 'Thirty', 40: 'Forty', 50: 'Fifty' },
  es: { 30: 'treinta', 40: 'cuarenta', 50: 'cincuenta' },
};

const hoy = new Date();
hoy.setHours(12, 0, 0, 0);

const fecha = ref(new Date(hoy));
const datos = ref(null);
const cargando = ref(true);
const error = ref(false);
const direccion = ref(1);
const anuncio = ref('');
const cache = new Map();
let turno = 0;

const claveDia = computed(() => fechaISO(fecha.value));
const esHoy = computed(() => claveDia.value === fechaISO(hoy));
const mesCorto = computed(() => fecha.value.toLocaleDateString(locale(), { month: 'short' }));
const diaSemana = computed(() => (esHoy.value ? t('inicio.talDia.hoy') : fecha.value.toLocaleDateString(locale(), { weekday: 'long' })));
const nombreDelDia = computed(() => nombreDe(fecha.value));

function nombreDe(d) {
  return d.toLocaleDateString(locale(), { month: 'long', day: 'numeric' });
}

function desplazar(dias) {
  const d = new Date(fecha.value);
  d.setDate(d.getDate() + dias);
  return d;
}

// lo que aun no ha salido este año no cuenta como "tal dia como hoy"
const visibles = computed(() => {
  const hoyIso = fechaISO(hoy);
  return ((datos.value && datos.value.years) || []).filter((e) => e.release_date <= hoyIso);
});

const destacado = computed(() => {
  const lista = visibles.value;
  if (!lista.length) return null;
  return lista.find((e) => e.id === datos.value.featured) || lista.reduce((m, e) => (e.added > m.added ? e : m), lista[0]);
});

const resto = computed(() => visibles.value.filter((e) => !destacado.value || e.id !== destacado.value.id));

function enPalabras(n) {
  if (n <= 20) return NUMEROS[idioma.actual][n];
  if (DECENAS[idioma.actual][n]) return DECENAS[idioma.actual][n];
  return String(n);
}

function hace(e) {
  const n = e.years_ago;
  if (n <= 0) return esHoy.value ? t('inicio.talDia.saleHoy') : t('inicio.talDia.salioAnio');
  return t(esHoy.value ? 'inicio.talDia.haceHoy' : 'inicio.talDia.haceDia', { n, palabra: enPalabras(n) });
}

function haceCorto(e) {
  const n = e.years_ago;
  if (n <= 0) return t('inicio.talDia.esteAnio');
  return t('inicio.talDia.haceCorto', { n });
}

function formato(n) {
  return numero(n);
}

async function cargar(forzar) {
  const clave = claveDia.value;
  const mio = ++turno;
  error.value = false;
  if (!forzar && cache.has(clave)) {
    datos.value = cache.get(clave);
    cargando.value = false;
    return;
  }
  cargando.value = true;
  try {
    const respuesta = await obtenerTalDia(clave);
    cache.set(clave, respuesta);
    if (mio !== turno) return;
    datos.value = respuesta;
  } catch (e) {
    if (mio === turno) error.value = true;
  } finally {
    if (mio === turno) {
      cargando.value = false;
      anuncio.value = error.value ? '' : t('inicio.talDia.mostrando', { dia: nombreDelDia.value });
    }
  }
}

function mover(dias) {
  direccion.value = dias;
  fecha.value = desplazar(dias);
  cargar();
}

function irAHoy() {
  direccion.value = fecha.value < hoy ? 1 : -1;
  fecha.value = new Date(hoy);
  cargar();
}

onMounted(() => cargar());
</script>

<style scoped>
.td-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px 32px;
  margin-bottom: 32px;
  padding-bottom: 20px;
  border-bottom: 1px solid var(--gd-rule);
}

.td-head__text {
  display: grid;
  gap: 8px;
}

.td-h2 {
  margin: 0;
  font-family: var(--gd-font-display);
  font-size: clamp(2rem, 3.4vw, 3rem);
  font-weight: 400;
  line-height: 1.05;
  letter-spacing: -0.015em;
  color: var(--gd-ink);
}

.td-muted {
  margin: 0;
  font-size: 0.9375rem;
  color: var(--gd-ink-3);
}

.td-nav {
  display: flex;
  align-items: center;
  gap: 8px;
}

.td-nav__btn {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border: 1px solid var(--gd-rule-strong);
  border-radius: 50%;
  background: transparent;
  color: var(--gd-ink);
  cursor: pointer;
  transition: border-color var(--gd-t-estado) ease;
}

.td-today {
  min-height: 44px;
  margin-right: 8px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--gd-ink);
  font: inherit;
  font-size: 0.9375rem;
  font-weight: 600;
  text-decoration: underline;
  text-decoration-color: var(--gd-brass);
  text-underline-offset: 5px;
  cursor: pointer;
}

/* ── hoja y pieza destacada ── */
.td-body {
  display: grid;
  grid-template-columns: clamp(150px, 16vw, 220px) minmax(0, 1fr);
  gap: clamp(24px, 4vw, 56px);
  align-items: start;
}

.td-pad {
  position: relative;
  aspect-ratio: 4 / 5;
  perspective: 900px;
}

/* las hojas de debajo: el bloque del calendario */
.td-pad::before,
.td-pad::after {
  content: "";
  position: absolute;
  left: 4px;
  right: 4px;
  bottom: -5px;
  height: 100%;
  border: 1px solid var(--gd-rule);
  border-radius: 2px;
  background: var(--gd-face);
}

.td-pad::after {
  left: 8px;
  right: 8px;
  bottom: -10px;
  z-index: -1;
}

.td-leaf {
  position: absolute;
  inset: 0;
  z-index: 1;
  display: grid;
  grid-template-rows: auto 1fr auto;
  justify-items: center;
  overflow: hidden;
  border: 1px solid var(--gd-rule-strong);
  border-radius: 2px;
  background: var(--gd-face);
  box-shadow: 0 22px 40px -30px rgb(0 0 0 / 0.7);
  transform-origin: top center;
  backface-visibility: hidden;
}

.td-leaf__month {
  justify-self: stretch;
  padding: 10px 0 8px;
  background: var(--gd-brass);
  color: var(--gd-ground);
  font-size: 0.875rem;
  font-weight: 700;
  letter-spacing: 0.24em;
  text-align: center;
  text-transform: uppercase;
}

.td-leaf__day {
  align-self: center;
  font-family: var(--gd-font-display);
  font-size: clamp(4.5rem, 8vw, 7rem);
  line-height: 1;
  color: var(--gd-ink);
  font-variant-numeric: lining-nums;
}

.td-leaf__weekday {
  padding-bottom: 14px;
  font-size: 0.875rem;
  color: var(--gd-ink-3);
}

/* hacia delante la hoja se arranca hacia arriba; hacia atras vuelve a caer */
.td-arrancar-leave-active,
.td-volver-enter-active {
  z-index: 2;
  transition: transform 520ms var(--gd-ease-in), opacity 520ms ease;
}

.td-arrancar-leave-to {
  transform: rotateX(78deg) translateY(-12%);
  opacity: 0;
}

.td-volver-enter-from {
  transform: rotateX(78deg) translateY(-12%);
  opacity: 0;
}

.td-volver-enter-active {
  transition-timing-function: var(--gd-ease);
}

.td-arrancar-enter-active,
.td-volver-leave-active {
  transition: opacity 200ms ease;
}

.td-arrancar-enter-from,
.td-volver-leave-to {
  opacity: 0.6;
}

.td-main {
  min-width: 0;
}

.td-skel {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
  gap: 12px 32px;
}

.td-skel__art {
  grid-row: span 3;
  aspect-ratio: 3 / 2;
}

.td-error,
.td-none {
  display: grid;
  gap: 8px;
  justify-items: start;
  padding-top: 24px;
}

.td-feature {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
  align-items: center;
  gap: 16px clamp(24px, 3.5vw, 48px);
  color: inherit;
  text-decoration: none;
  animation: td-aparecer 600ms var(--gd-ease) both;
}

.td-feature__art {
  display: block;
  padding: 8px;
  border: 1px solid var(--gd-brass);
  background: var(--gd-face);
  transition: box-shadow 300ms ease;
}

.td-feature__art :deep(img) {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 3 / 2;
  object-fit: cover;
}

.td-feature__text {
  display: grid;
  gap: 12px;
}

.td-feature__kicker {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--gd-brass);
}

.td-feature__name {
  font-family: var(--gd-font-display);
  font-size: clamp(1.75rem, 3.2vw, 2.75rem);
  line-height: 1.06;
  color: var(--gd-ink);
  text-wrap: balance;
}

.td-feature__count {
  font-size: 0.875rem;
  color: var(--gd-ink-3);
}

.td-feature__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 0.9375rem;
  color: var(--gd-ink-3);
}

/* ── los demas años ── */
.td-years {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr));
  gap: 0 32px;
  margin: clamp(40px, 5vw, 64px) 0 0;
  padding: 0;
  list-style: none;
}

.td-years li {
  border-top: 1px solid var(--gd-rule);
  animation: td-aparecer 500ms var(--gd-ease) both;
  animation-delay: calc(var(--i) * 35ms);
}

.td-year {
  display: grid;
  grid-template-columns: 4rem 56px minmax(0, 1fr) auto;
  align-items: center;
  gap: 14px;
  min-height: 64px;
  padding: 8px 0;
  color: inherit;
  text-decoration: none;
}

.td-year__num {
  font-family: var(--gd-font-display);
  font-size: 1.5rem;
  line-height: 1;
  color: var(--gd-brass);
  font-variant-numeric: lining-nums tabular-nums;
}

.td-year :deep(.td-year__thumb) {
  display: block;
  width: 56px;
  height: 36px;
  object-fit: cover;
  border: 1px solid var(--gd-rule);
}

.td-year__text {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.td-year__name {
  overflow: hidden;
  font-weight: 600;
  color: var(--gd-ink);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.td-year__ago {
  font-size: 0.8125rem;
  color: var(--gd-ink-3);
}

.td-nav__btn:focus-visible,
.td-today:focus-visible,
.td-feature:focus-visible,
.td-year:focus-visible {
  outline: 2px solid var(--gd-brass);
  outline-offset: 4px;
}

@media (hover: hover) {
  .td-nav__btn:hover {
    border-color: var(--gd-brass);
  }

  .td-feature:hover .td-feature__art {
    box-shadow: 0 0 0 1px var(--gd-brass);
  }

  .td-year:hover .td-year__name {
    text-decoration: underline;
    text-decoration-color: var(--gd-brass);
    text-underline-offset: 4px;
  }
}

@keyframes td-aparecer {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: none; }
}

@media (max-width: 760px) {
  .td-body {
    grid-template-columns: 112px minmax(0, 1fr);
    gap: 20px;
  }

  .td-leaf__day {
    font-size: 3.5rem;
  }

  .td-leaf__month {
    padding: 6px 0 5px;
    font-size: 0.75rem;
  }

  .td-leaf__weekday {
    padding-bottom: 8px;
    font-size: 0.75rem;
  }

  .td-feature,
  .td-skel {
    grid-template-columns: minmax(0, 1fr);
  }

  .td-feature__name {
    font-size: 1.5rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .td-arrancar-leave-active,
  .td-volver-enter-active {
    transition: opacity var(--gd-t-estado) ease;
  }

  .td-arrancar-leave-to,
  .td-volver-enter-from {
    transform: none;
  }

  .td-feature,
  .td-years li {
    animation: none;
  }
}

/* en el telefono el nombre del juego puede ocupar dos lineas */
@media (max-width: 480px) {
  .td-year__name {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    white-space: normal;
    line-height: 1.3;
  }
}
</style>
