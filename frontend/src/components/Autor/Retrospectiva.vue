<template>
  <div class="rt card-world">

    <!-- cargando -->
    <div v-if="cargando" class="rt-shell rt-skel" aria-busy="true">
      <span class="sr-only" role="status">{{ $t('autor.cargando') }}</span>
      <Skeleton width="120px" height="0.9rem" radius="2px" />
      <Skeleton width="min(640px, 90%)" height="clamp(3rem, 8vw, 6rem)" radius="2px" />
      <Skeleton width="180px" height="2rem" radius="2px" />
      <div class="rt-skel__row">
        <Skeleton v-for="n in 3" :key="n" width="100%" height="200px" radius="2px" />
      </div>
    </div>

    <!-- no existe o ha fallado -->
    <div v-else-if="error" class="rt-shell rt-missing" role="alert">
      <p class="rt-kicker">{{ etiquetaBase }}</p>
      <h1 class="rt-missing__title">{{ error === 'not-found' ? $t('autor.noExiste') : $t('autor.noAbre') }}</h1>
      <p class="rt-muted">
        {{ error === 'not-found' ? $t('autor.noExisteTexto') : $t('autor.noAbreTexto') }}
      </p>
      <div class="rt-missing__actions">
        <button v-if="error !== 'not-found'" type="button" class="rt-btn" @click="cargar">{{ $t('autor.reintentar') }}</button>
        <router-link to="/content/overview" class="rt-btn rt-btn--quiet">{{ $t('autor.verCatalogo') }}</router-link>
      </div>
    </div>

    <template v-else-if="autor">

      <!-- cabecera: el cartel de la exposicion -->
      <header class="rt-hero" :class="{ 'rt-hero--portrait': autor.image }">
        <div class="rt-hero__wall" aria-hidden="true">
          <img v-if="autor.background" :src="fondo" alt="" class="rt-hero__bg" decoding="async" />
        </div>

        <div class="rt-shell rt-hero__in">
          <figure v-if="autor.image" class="rt-portrait">
            <GameImage :src="autor.image" variant="thumb" :alt="$t('autor.retrato', { nombre: autor.name })" width="420" height="560" eager />
          </figure>

          <div class="rt-hero__text">
            <p class="rt-kicker rt-in" style="--d: 0">{{ etiqueta }}</p>
            <h1 class="rt-name"><span class="rt-name__line" style="--d: 1">{{ autor.name }}</span></h1>
            <p v-if="tramo" class="rt-span rt-in" style="--d: 2">
              <span class="sr-only">{{ $t('autor.obrasDe') }}</span>{{ tramo }}
            </p>

            <dl class="rt-facts">
              <div class="rt-in" style="--d: 3">
                <dt>{{ $t('autor.expuestas') }}</dt>
                <dd>
                  <strong>{{ formato(autor.works.length) }}</strong>
                  <span v-if="autor.games_count > autor.works.length">{{ $t('autor.deTotal', { n: formato(autor.games_count) }) }}</span>
                  <span v-else>{{ $t('autor.obras', { n: autor.works.length }) }}</span>
                </dd>
              </div>
              <div v-if="autor.metacritic_average" class="rt-in" style="--d: 4">
                <dt>{{ $t('autor.mediaMc') }}</dt>
                <dd><strong>{{ formato(autor.metacritic_average) }}</strong><span>{{ $t('autor.sobre', { n: formato(autor.metacritic_count) }) }}</span></dd>
              </div>
              <div v-if="autor.works.length" class="rt-in" style="--d: 5">
                <dt>{{ $t('autor.enGaleria') }}</dt>
                <dd><strong>{{ formato(enGaleria) }}</strong><span>{{ $t('autor.deTotal', { n: formato(autor.works.length) }) }}</span></dd>
              </div>
            </dl>
          </div>
        </div>
      </header>

      <div class="rt-shell">

        <!-- texto de sala y piezas destacadas -->
        <div v-if="autor.about.length || destacadas.length" class="rt-intro">
          <div v-if="autor.about.length" class="rt-about">
            <h2 class="rt-h3">{{ $t('autor.acerca') }}</h2>
            <div id="rt-about-text" class="rt-prose" :class="{ 'is-clamped': textoLargo && !textoAbierto }"
              :lang="autor.about_translated ? 'es-x-mtfrom-en' : null">
              <p v-for="(parrafo, i) in parrafosVisibles" :key="i">{{ parrafo }}</p>
            </div>
            <button v-if="textoLargo" type="button" class="rt-text-btn" aria-controls="rt-about-text"
              :aria-expanded="textoAbierto" @click="textoAbierto = !textoAbierto">
              {{ textoAbierto ? $t('autor.leerMenos') : $t('autor.leerMas') }}
            </button>
            <TraducidoPorGoogle v-if="autor.about_translated" />
          </div>

          <div v-if="destacadas.length" class="rt-best" :class="{ 'rt-best--pair': destacadas.length > 1 }">
            <h2 class="rt-h3">{{ $t('autor.conocido') }}</h2>
            <ul class="rt-best__list">
              <li v-for="pieza in destacadas" :key="pieza.obra.id">
                <router-link v-obra="pieza.obra" :to="'/game/' + pieza.obra.id" class="rt-best__link">
                  <span class="rt-best__art">
                    <GameImage :src="pieza.obra.imge_url" variant="crop" alt="" width="600" height="400" />
                  </span>
                  <span class="rt-best__label">{{ pieza.etiqueta }}</span>
                  <span class="rt-best__name">{{ pieza.obra.name }}</span>
                  <span class="rt-best__meta">
                    <span v-if="pieza.obra.metacritic" class="cw-mc" :class="claseMetacritic(pieza.obra.metacritic)"><span class="sr-only">Metacritic </span>{{ pieza.obra.metacritic }}</span>
                    <span>{{ año(pieza.obra.release_date) }}</span>
                    <span v-if="pieza.obra.added">{{ $t('autor.bibliotecas', { n: formato(pieza.obra.added) }) }}</span>
                  </span>
                </router-link>
              </li>
            </ul>
          </div>
        </div>

        <!-- trayectoria: obras por año -->
        <section v-if="tira.length > 1" class="rt-room" aria-labelledby="rt-career-title">
          <header class="rt-room__head">
            <h2 id="rt-career-title" class="rt-h2">{{ $t('autor.trayectoria') }}</h2>
            <p class="rt-muted">{{ notaTrayectoria }}</p>
          </header>

          <div ref="tiraEl" class="rt-strip" :class="{ 'is-visible': tiraVisible }" :style="{ '--cols': tira.length }"
            @mouseleave="punta = null">
            <div class="rt-strip__bars">
              <template v-for="(col, i) in tira" :key="col.año">
                <button v-if="col.obras.length && tiraInteractiva" type="button" class="rt-strip__col"
                  :style="{ '--h': col.obras.length / maxPorAño, '--i': i }"
                  :aria-label="$t('autor.columna', { anio: col.año, n: col.obras.length })"
                  :aria-describedby="punta === col.año ? 'rt-tip' : null"
                  @mouseenter="punta = col.año" @focus="punta = col.año" @blur="punta = null"
                  @click="irAlAño(col.año)">
                  <span class="rt-strip__bar"></span>
                </button>
                <span v-else-if="col.obras.length" class="rt-strip__col rt-strip__col--static" :style="{ '--h': col.obras.length / maxPorAño, '--i': i }" aria-hidden="true"><span class="rt-strip__bar"></span></span>
                <span v-else class="rt-strip__col rt-strip__col--empty" aria-hidden="true"><span class="rt-strip__bar"></span></span>
              </template>
            </div>

            <div class="rt-strip__axis" aria-hidden="true">
              <span v-for="col in marcasDelEje" :key="col.año" class="rt-strip__tick"
                :style="{ '--x': (col.indice + 0.5) / tira.length }">{{ col.año }}</span>
            </div>

            <div v-if="puntaCol" id="rt-tip" class="rt-tip" role="tooltip"
              :style="{ '--x': (puntaCol.indice + 0.5) / tira.length }">
              <strong>{{ puntaCol.año }}</strong>
              <span v-for="obra in puntaCol.obras.slice(0, 3)" :key="obra.id" class="rt-tip__item">{{ obra.name }}</span>
              <span v-if="puntaCol.obras.length > 3" class="rt-tip__more">{{ $t('autor.yMas', { n: puntaCol.obras.length - 3 }) }}</span>
            </div>
          </div>
        </section>

        <!-- la obra, año a año -->
        <section v-if="autor.works.length" class="rt-room" aria-labelledby="rt-works-title">
          <header class="rt-room__head">
            <h2 id="rt-works-title" class="rt-h2">{{ $t('autor.laObra') }}</h2>
            <p class="rt-muted">{{ notaObras }}</p>
          </header>

          <ol class="rt-wall">
            <li v-for="(pieza, i) in muro" :key="pieza.obra.id" :id="pieza.primero ? 'rt-y-' + pieza.clave : null"
              class="rt-piece" :class="{ 'is-first': pieza.primero, 'is-target': objetivo === pieza.clave, 'is-visible': visibles.has(pieza.obra.id) }"
              :style="{ '--k': i % 4 }" :data-rt-reveal="pieza.obra.id">
              <p class="rt-piece__year" :tabindex="pieza.primero ? -1 : null">
                <span :aria-hidden="pieza.primero ? null : 'true'">{{ pieza.año || $t('autor.sinFecha') }}</span>
              </p>
              <router-link :to="'/game/' + pieza.obra.id" class="rt-work"
                :class="estadoDe(pieza.obra.id) !== undefined ? 'rt-work--owned' : null"
                :style="estadoDe(pieza.obra.id) ? { '--rt-frame': 'var(--gd-' + PIGMENTO[estadoDe(pieza.obra.id)] + ')' } : null">
                <span class="rt-work__art">
                  <GameImage :src="pieza.obra.imge_url" variant="crop" alt="" width="600" height="400" />
                  <span v-if="etiquetaDestacada(pieza.obra.id)" class="rt-work__badge">{{ etiquetaDestacada(pieza.obra.id) }}</span>
                </span>
                <span class="rt-work__name">{{ pieza.obra.name }}</span>
                <span class="rt-work__meta">
                  <span v-if="pieza.obra.metacritic" class="cw-mc" :class="claseMetacritic(pieza.obra.metacritic)"><span class="sr-only">Metacritic </span>{{ pieza.obra.metacritic }}</span>
                  <span v-if="pieza.obra.genres.length">{{ pieza.obra.genres.map(function (g) { return datoRawg('generos', g); }).join(', ') }}</span>
                </span>
                <span v-if="estadoDe(pieza.obra.id) !== undefined" class="rt-work__owned">
                  <StatusIcon v-if="estadoDe(pieza.obra.id)" :status="estadoDe(pieza.obra.id)" />
                  <i v-else aria-hidden="true" class="pi pi-bookmark-fill"></i>
                  {{ estadoDe(pieza.obra.id) ? STATUS_META[estadoDe(pieza.obra.id)].label : $t('autor.enGaleria') }}
                </span>
              </router-link>
            </li>
          </ol>
        </section>

        <p v-else class="rt-empty">{{ $t('autor.sinObras') }}</p>

        <!-- lo que esta por venir y lo que no se cuelga -->
        <div v-if="autor.upcoming.length || autor.extras.length" class="rt-annex">
          <section v-if="autor.upcoming.length" aria-labelledby="rt-next-title">
            <h2 id="rt-next-title" class="rt-h3">{{ $t('autor.porSalir') }}</h2>
            <ul class="rt-list">
              <li v-for="obra in autor.upcoming" :key="obra.id">
                <router-link :to="'/game/' + obra.id">{{ obra.name }}</router-link>
                <span class="rt-muted">{{ obra.release_date ? formatearFecha(obra.release_date) : $t('autor.fechaPorAnunciar') }}</span>
              </li>
            </ul>
          </section>

          <details v-if="autor.extras.length" class="rt-extras">
            <summary>
              <span>{{ $t('autor.extras', { n: autor.extras.length }) }}</span>
              <span class="rt-muted">{{ $t('autor.extrasNota') }}</span>
              <i aria-hidden="true" class="pi pi-chevron-down"></i>
            </summary>
            <ul class="rt-list rt-list--compact">
              <li v-for="obra in autor.extras" :key="obra.id">
                <router-link :to="'/game/' + obra.id">{{ obra.name }}</router-link>
                <span class="rt-muted">{{ año(obra.release_date) || $t('autor.sinFecha') }}</span>
              </li>
            </ul>
          </details>
        </div>

        <p class="rt-credit">{{ $t('autor.credito') }}</p>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, ref, watch, onMounted, onBeforeUnmount, nextTick } from 'vue';
import { useRoute } from 'vue-router';
import Skeleton from '../Skeleton/Skeleton.vue';
import GameImage from '../Image/GameImage.vue';
import StatusIcon from '../CardWorld/StatusIcon.vue';
import TraducidoPorGoogle from '../Idioma/TraducidoPorGoogle.vue';
import { STATUS_META } from '../../utils/statusMeta.js';
import { claseMetacritic } from '../../utils/metacritic.js';
import { imagenRawg } from '../../utils/rawgImagen.js';
import { obtenerRetrospectiva } from '../../services/gameDetail.js';
import { obtenerListaDeFavoritos } from '../../services/favorites_area.js';
import { estadoAutenticacion } from '../../store/autenticacion.js';
import { t, numero, fecha, datoRawg, idioma } from '../../i18n';
import { descifrarCambio } from '../../i18n/transicion.js';

// Retrospectiva de un estudio, una editora o un creador: su obra colgada
// en orden de salida, con lo que el visitante ya tiene en su galeria

const PIGMENTO = { pendiente: 'pending', jugando: 'playing', pausado: 'paused', completado: 'completed' };
const MAX_OBRAS = 40;

const route = useRoute();
const autor = ref(null);
const cargando = ref(true);
const error = ref(null);
const estados = ref(new Map());
const textoAbierto = ref(false);
const punta = ref(null);
const tiraEl = ref(null);
const tiraVisible = ref(false);
const objetivo = ref(null);
// con menos de 24px por año las barras no son objetivo de toque fiable:
// la tira queda como dibujo y el muro de obras lleva los mismos años
const tiraInteractiva = ref(true);
let medidor = null;
// piezas ya descubiertas: en estado y no a mano en el DOM, porque Vue
// rehace el atributo class al cambiar cualquier otra clase de la pieza
const visibles = ref(new Set());

let observador = null;
let peticion = 0;

const tipo = computed(() => route.meta.autor);
const etiquetaBase = computed(() => t('autor.tipo.' + (['developer', 'publisher', 'creator'].includes(tipo.value) ? tipo.value : 'developer')));

const etiqueta = computed(() => {
  if (!autor.value) return etiquetaBase.value;
  if (tipo.value === 'creator' && autor.value.positions.length) return autor.value.positions.map((p) => datoRawg('puestos', p)).join(' · ');
  return etiquetaBase.value;
});

const fondo = computed(() => imagenRawg(autor.value && autor.value.background, 'wide'));

const tramo = computed(() => {
  const a = autor.value;
  if (!a || !a.since) return '';
  return a.since === a.latest ? String(a.since) : a.since + '\u2013' + a.latest;
});

const textoLargo = computed(() => {
  const parrafos = autor.value ? autor.value.about : [];
  return parrafos.length > 2 || parrafos.join(' ').length > 520;
});

const parrafosVisibles = computed(() => {
  const parrafos = autor.value ? autor.value.about : [];
  return textoLargo.value && !textoAbierto.value ? parrafos.slice(0, 2) : parrafos;
});

const porId = computed(() => {
  const mapa = new Map();
  (autor.value ? autor.value.works : []).forEach((o) => mapa.set(o.id, o));
  return mapa;
});

const destacadas = computed(() => {
  const a = autor.value;
  if (!a) return [];
  const mejor = porId.value.get(a.best_rated);
  const masTenida = porId.value.get(a.most_collected);
  if (mejor && masTenida && mejor.id === masTenida.id) {
    return [{ obra: mejor, etiqueta: t('autor.destacada.ambas') }];
  }
  const piezas = [];
  if (mejor) piezas.push({ obra: mejor, etiqueta: t('autor.destacada.valorada') });
  if (masTenida) piezas.push({ obra: masTenida, etiqueta: t('autor.destacada.coleccionada') });
  return piezas;
});

function etiquetaDestacada(id) {
  const a = autor.value;
  if (!a || a.works.length < 3) return '';
  if (id === a.best_rated && id === a.most_collected) return t('autor.destacada.conocida');
  if (id === a.best_rated) return t('autor.destacada.valorada');
  if (id === a.most_collected) return t('autor.destacada.coleccionada');
  return '';
}

const enGaleria = computed(() => (autor.value ? autor.value.works.filter((o) => estados.value.has(o.id)).length : 0));

function estadoDe(id) {
  return estados.value.has(id) ? estados.value.get(id) : undefined;
}

function año(fecha) {
  return fecha ? Number(fecha.slice(0, 4)) : null;
}

// la obra en un solo muro; el año se escribe encima de cada pieza y la
// primera de cada año es el ancla a la que salta la trayectoria
const muro = computed(() => {
  let anterior;
  return (autor.value ? autor.value.works : []).map((obra) => {
    const y = año(obra.release_date);
    const clave = y || 'undated';
    const pieza = { obra, año: y, clave, primero: clave !== anterior };
    anterior = clave;
    return pieza;
  });
});

const tira = computed(() => {
  const a = autor.value;
  if (!a || !a.since) return [];
  const columnas = [];
  for (let y = a.since; y <= a.latest; y++) {
    columnas.push({ año: y, indice: y - a.since, obras: a.works.filter((o) => año(o.release_date) === y) });
  }
  return columnas;
});

const maxPorAño = computed(() => Math.max(1, ...tira.value.map((c) => c.obras.length)));

// primer y ultimo año siempre; entre medias, las decadas (o cada cinco
// años si el tramo es corto) que no pisen a los extremos
const marcasDelEje = computed(() => {
  const cols = tira.value;
  if (!cols.length) return [];
  const paso = cols.length > 24 ? 10 : 5;
  const minimo = Math.max(2, Math.round(cols.length / 12));
  return cols.filter((c, i) => {
    if (i === 0 || i === cols.length - 1) return true;
    return c.año % paso === 0 && i >= minimo && cols.length - 1 - i >= minimo;
  });
});

const puntaCol = computed(() => tira.value.find((c) => c.año === punta.value && c.obras.length) || null);

const notaTrayectoria = computed(() => {
  const activos = tira.value.filter((c) => c.obras.length).length;
  const pico = tira.value.reduce((m, c) => (c.obras.length > m.obras.length ? c : m), tira.value[0]);
  if (pico && pico.obras.length > 1) return t('autor.notaTiraPico', { activos, total: tira.value.length, anio: pico.año });
  return t('autor.notaTira', { activos, total: tira.value.length });
});

const notaObras = computed(() => {
  const a = autor.value;
  const total = a.works.length + a.extras.length + a.upcoming.length;
  if (a.games_count > total && total >= MAX_OBRAS) {
    return t('autor.notaObrasTope', { tope: MAX_OBRAS, total: formato(a.games_count) });
  }
  return t('autor.notaObras');
});

function formato(n) {
  return numero(n);
}

function formatearFecha(valor) {
  const d = new Date(valor + 'T00:00:00');
  return isNaN(d) ? valor : fecha(d, { year: 'numeric', month: 'short', day: 'numeric' });
}

function sinMovimiento() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

let temporizadorObjetivo = null;

function irAlAño(y) {
  const pieza = document.getElementById('rt-y-' + y);
  if (!pieza) return;
  visibles.value = new Set(autor.value.works.map((o) => o.id));
  pieza.scrollIntoView({ behavior: sinMovimiento() ? 'auto' : 'smooth', block: 'center' });
  const titulo = pieza.querySelector('.rt-piece__year');
  if (titulo) titulo.focus({ preventScroll: true });
  // las piezas de ese año se encienden un momento para orientarse
  objetivo.value = y;
  clearTimeout(temporizadorObjetivo);
  temporizadorObjetivo = setTimeout(() => { objetivo.value = null; }, 1800);
}

function observar() {
  if (observador) observador.disconnect();
  observador = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      if (!e.isIntersecting) return;
      if (e.target === tiraEl.value) tiraVisible.value = true;
      else visibles.value = new Set(visibles.value).add(Number(e.target.dataset.rtReveal));
      observador.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
  document.querySelectorAll('[data-rt-reveal]').forEach((el) => observador.observe(el));
  if (tiraEl.value) observador.observe(tiraEl.value);

  if (medidor) medidor.disconnect();
  if (tiraEl.value) {
    medidor = new ResizeObserver(([entrada]) => {
      tiraInteractiva.value = entrada.contentRect.width / Math.max(1, tira.value.length) >= 24;
    });
    medidor.observe(tiraEl.value);
  }
}

async function cargarGaleria(obras) {
  if (!estadoAutenticacion.usuario || !obras.length) return;
  const ids = new Set(obras.map((o) => o.id));
  const mapa = new Map();
  try {
    const datos = await obtenerListaDeFavoritos();
    ((datos && datos.favorites) || []).forEach((juego) => {
      if (ids.has(juego.id)) mapa.set(juego.id, juego.status || null);
    });
  } catch (e) { /* sin galeria la sala se ve igual */ }
  estados.value = mapa;
}

async function cargar() {
  const id = route.params.id;
  const mio = ++peticion;
  cargando.value = true;
  error.value = null;
  autor.value = null;
  estados.value = new Map();
  textoAbierto.value = false;
  tiraVisible.value = false;
  visibles.value = new Set();
  punta.value = null;

  const pedido = idioma.actual;
  try {
    const datos = await obtenerRetrospectiva(tipo.value, id, pedido);
    if (mio !== peticion) return;
    autor.value = datos;
    if (pedido !== idioma.actual) actualizarBiografia();
    document.title = 'Game Rank - ' + datos.name;
    cargarGaleria(datos.works);
  } catch (e) {
    if (mio !== peticion) return;
    error.value = e && e.response && e.response.status === 404 ? 'not-found' : 'error';
  } finally {
    if (mio === peticion) cargando.value = false;
  }
  await nextTick();
  observar();
}

// la biografia llega traducida del servidor: al cambiar de idioma se pide
// otra vez y se descifra al llegar
async function actualizarBiografia() {
  if (!autor.value) return;
  const mio = peticion;
  const pedido = idioma.actual;
  let datos;
  try {
    datos = await obtenerRetrospectiva(tipo.value, route.params.id, pedido);
  } catch (e) {
    return;
  }
  if (mio !== peticion || pedido !== idioma.actual || !autor.value) return;
  descifrarCambio(() => {
    autor.value.about = datos.about;
    autor.value.about_translated = datos.about_translated;
  });
}

watch(() => idioma.actual, actualizarBiografia);

watch(() => [route.meta.autor, route.params.id], (nuevo, viejo) => {
  if (!nuevo[1] || (viejo && nuevo[0] === viejo[0] && nuevo[1] === viejo[1])) return;
  window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  cargar();
});

onMounted(cargar);
onBeforeUnmount(() => {
  if (observador) observador.disconnect();
  if (medidor) medidor.disconnect();
  clearTimeout(temporizadorObjetivo);
});
</script>

<style scoped>
.rt {
  --rt-gutter: clamp(16px, 4vw, 48px);
  padding-bottom: 140px;
}

.rt-shell {
  box-sizing: border-box;
  width: 100%;
  max-width: 1320px;
  margin: 0 auto;
  padding: 0 var(--rt-gutter);
}

.rt-muted {
  margin: 0;
  font-size: 0.9375rem;
  color: var(--gd-ink-3);
}

.rt-kicker {
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--gd-brass);
}

.rt-h2 {
  margin: 0;
  font-family: var(--gd-font-display);
  font-size: clamp(2rem, 3.4vw, 3rem);
  font-weight: 400;
  line-height: 1.05;
  letter-spacing: -0.015em;
  color: var(--gd-ink);
}

.rt-h3 {
  margin: 0 0 18px;
  font-size: 0.8125rem;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--gd-ink-3);
}

/* ── cargando y error ── */
.rt-skel {
  display: grid;
  gap: 22px;
  padding-top: clamp(64px, 9vw, 120px);
}

.rt-skel__row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 24px;
  margin-top: 40px;
}

.rt-missing {
  display: grid;
  gap: 18px;
  justify-items: start;
  padding-top: clamp(80px, 12vw, 160px);
}

.rt-missing__title {
  max-width: 18ch;
  margin: 0;
  font-family: var(--gd-font-display);
  font-size: clamp(2.5rem, 5vw, 4rem);
  font-weight: 400;
  line-height: 1.05;
  color: var(--gd-ink);
}

.rt-missing__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 8px;
}

.rt-btn {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 20px;
  border: 1px solid var(--gd-ink);
  border-radius: 2px;
  background: var(--gd-ink);
  color: var(--gd-ground);
  font: inherit;
  font-size: 0.9375rem;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
}

.rt-btn--quiet {
  background: transparent;
  color: var(--gd-ink);
  border-color: var(--gd-rule-strong);
}

/* ── cabecera ── */
.rt-hero {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  padding: clamp(72px, 11vw, 150px) 0 clamp(48px, 6vw, 80px);
  border-bottom: 1px solid var(--gd-rule);
}

.rt-hero__wall {
  position: absolute;
  inset: 0;
  z-index: -1;
  background: radial-gradient(ellipse 70% 90% at 50% -10%, var(--gd-wall-light), transparent 70%);
}

.rt-hero__bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0.09;
  filter: grayscale(0.8) blur(6px);
  transform: scale(1.08);
  mask-image: linear-gradient(to bottom, #000 0%, transparent 85%);
}

.rt-hero__in {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: end;
  gap: clamp(28px, 5vw, 64px);
}

.rt-hero--portrait .rt-hero__in {
  grid-template-columns: clamp(140px, 18vw, 240px) minmax(0, 1fr);
}

.rt-portrait {
  margin: 0;
  padding: 10px;
  border: 1px solid var(--gd-brass);
  background: var(--gd-mat, var(--gd-face));
  box-shadow: 0 24px 48px -28px rgb(0 0 0 / 0.6);
  animation: pared-bajar 900ms var(--gd-ease) both;
}

.rt-portrait :deep(img) {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 3 / 4;
  object-fit: cover;
}

.rt-name {
  margin: 14px 0 0;
  overflow: hidden;
  padding-bottom: 0.08em;
  font-family: var(--gd-font-display);
  font-size: clamp(3rem, 8.5vw, 7.5rem);
  font-weight: 400;
  line-height: 0.95;
  letter-spacing: -0.03em;
  color: var(--gd-ink);
  text-wrap: balance;
}

.rt-name__line {
  display: block;
  animation: rt-subir 1.1s var(--gd-ease) both;
  animation-delay: calc(var(--d) * 90ms);
}

.rt-span {
  margin: 18px 0 0;
  font-family: var(--gd-font-display);
  font-size: clamp(1.5rem, 2.6vw, 2.25rem);
  line-height: 1;
  color: var(--gd-brass);
  font-variant-numeric: lining-nums tabular-nums;
}

.rt-in {
  animation: rt-aparecer 0.8s var(--gd-ease) both;
  animation-delay: calc(160ms + var(--d) * 90ms);
}

.rt-facts {
  display: flex;
  flex-wrap: wrap;
  gap: 0;
  margin: clamp(32px, 4vw, 48px) 0 0;
  border-top: 1px solid var(--gd-rule);
}

.rt-facts > div {
  min-width: 160px;
  padding: 18px 40px 0 0;
}

.rt-facts > div + div {
  padding-left: 28px;
  border-left: 1px solid var(--gd-rule);
}

.rt-facts dt {
  font-size: 0.8125rem;
  color: var(--gd-ink-3);
}

.rt-facts dd {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin: 6px 0 0;
  color: var(--gd-ink-3);
  font-size: 0.9375rem;
}

.rt-facts strong {
  font-family: var(--gd-font-display);
  font-size: 2rem;
  font-weight: 400;
  line-height: 1;
  color: var(--gd-ink);
  font-variant-numeric: tabular-nums;
}

/* ── texto y destacadas ── */
.rt-intro {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
  gap: clamp(40px, 6vw, 96px);
  align-items: start;
  padding-top: clamp(56px, 7vw, 96px);
}

.rt-intro > :only-child {
  grid-column: 1 / -1;
  max-width: 760px;
}

.rt-prose {
  max-width: 62ch;
  color: var(--gd-ink-2);
  font-size: 1.0625rem;
  line-height: 1.7;
  text-wrap: pretty;
}

.rt-prose p {
  margin: 0 0 1em;
}

.rt-prose.is-clamped {
  max-height: calc(1.7em * 8);
  overflow: hidden;
  mask-image: linear-gradient(to bottom, #000 60%, transparent);
}

.rt-text-btn {
  min-height: 44px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--gd-ink);
  font: inherit;
  font-weight: 600;
  text-decoration: underline;
  text-decoration-color: var(--gd-brass);
  text-underline-offset: 5px;
  cursor: pointer;
}

.rt-best__list {
  display: grid;
  gap: 24px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.rt-best--pair .rt-best__list {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.rt-best__link {
  display: grid;
  gap: 8px;
  color: inherit;
  text-decoration: none;
}

.rt-best__art {
  display: block;
  overflow: hidden;
  padding: 8px;
  border: 1px solid var(--gd-rule-strong);
  background: var(--gd-face);
  transition: border-color var(--gd-t-estado) ease;
}

.rt-best__art :deep(img) {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 3 / 2;
  object-fit: cover;
  transition: transform 700ms var(--gd-ease);
}

.rt-best__label {
  margin-top: 8px;
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--gd-brass);
}

.rt-best__name {
  font-family: var(--gd-font-display);
  font-size: clamp(1.5rem, 2.2vw, 2rem);
  line-height: 1.1;
  color: var(--gd-ink);
}

.rt-best__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  color: var(--gd-ink-3);
  font-size: 0.9375rem;
}

/* ── salas ── */
.rt-room {
  padding-top: clamp(80px, 9vw, 130px);
}

.rt-room__head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px 32px;
  margin-bottom: clamp(28px, 3vw, 40px);
}

/* ── tira de trayectoria ── */
.rt-strip {
  position: relative;
  padding-top: 8px;
}

.rt-strip__bars {
  display: grid;
  grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
  gap: 2px;
  height: 120px;
  border-bottom: 1px solid var(--gd-rule-strong);
}

.rt-strip__col {
  position: relative;
  display: flex;
  align-items: flex-end;
  height: 100%;
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
}

.rt-strip__col--empty,
.rt-strip__col--static {
  cursor: default;
}

.rt-strip__bar {
  display: block;
  width: min(100%, 14px);
  margin: 0 auto;
  height: max(3px, calc(var(--h, 0) * 100%));
  border-radius: 2px 2px 0 0;
  background: var(--gd-brass);
  transform-origin: bottom;
  transform: scaleY(0);
  transition: transform 900ms var(--gd-ease), opacity var(--gd-t-estado) ease;
  transition-delay: calc(var(--i, 0) * 18ms);
}

.rt-strip__col--empty .rt-strip__bar {
  width: 3px;
  height: 3px;
  border-radius: 50%;
  margin-bottom: 6px;
  background: var(--gd-rule-strong);
}

.rt-strip.is-visible .rt-strip__bar {
  transform: scaleY(1);
}

.rt-strip__bars:has(.rt-strip__col:hover, .rt-strip__col:focus-visible) .rt-strip__col:not(:hover, :focus-visible) .rt-strip__bar {
  opacity: 0.45;
}

.rt-strip__col:focus-visible {
  outline: 2px solid var(--gd-focus, var(--gd-brass));
  outline-offset: 2px;
}

.rt-strip__axis {
  position: relative;
  height: 28px;
  font-size: 0.8125rem;
  color: var(--gd-ink-3);
  font-variant-numeric: tabular-nums;
}

.rt-strip__tick {
  position: absolute;
  top: 8px;
  left: calc(var(--x) * 100%);
  transform: translateX(-50%);
}

.rt-strip__tick:first-child {
  transform: translateX(-30%);
}

.rt-strip__tick:last-child {
  transform: translateX(-70%);
}

.rt-tip {
  position: absolute;
  bottom: calc(100% - 4px);
  left: clamp(110px, calc(var(--x) * 100%), calc(100% - 110px));
  z-index: 3;
  display: grid;
  gap: 2px;
  width: max-content;
  max-width: 240px;
  padding: 10px 12px;
  border: 1px solid var(--gd-rule-strong);
  border-radius: 2px;
  background: var(--gd-face);
  box-shadow: 0 12px 28px -16px rgb(0 0 0 / 0.5);
  transform: translateX(-50%);
  font-size: 0.875rem;
  color: var(--gd-ink-2);
  pointer-events: none;
}

.rt-tip strong {
  font-family: var(--gd-font-display);
  font-size: 1.125rem;
  font-weight: 400;
  color: var(--gd-ink);
}

.rt-tip__more {
  color: var(--gd-ink-3);
}

/* ── la obra año a año ── */
.rt-wall {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr));
  gap: 48px 28px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.rt-piece {
  display: grid;
  align-content: start;
  gap: 14px;
  scroll-margin-top: calc(var(--sh-head, 72px) + 24px);
}

.rt-piece__year {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 0;
  font-family: var(--gd-font-display);
  font-size: 1.75rem;
  line-height: 1;
  color: var(--gd-ink-3);
  font-variant-numeric: lining-nums tabular-nums;
}

/* el año abre su grupo; las piezas siguientes del mismo año lo repiten
   en tono bajo */
.rt-piece__year::after {
  content: "";
  flex: 1;
  height: 1px;
  background: var(--gd-rule);
}

.rt-piece.is-first .rt-piece__year {
  color: var(--gd-ink);
}

.rt-piece.is-first .rt-piece__year::after {
  background: linear-gradient(to right, var(--gd-brass), var(--gd-rule) 40%);
}

.rt-piece__year:focus {
  outline: none;
}

.rt-piece__year:focus-visible {
  outline: 2px solid var(--gd-brass);
  outline-offset: 6px;
}

.rt-piece.is-target .rt-work__art {
  border-color: var(--gd-brass);
  box-shadow: 0 0 0 1px var(--gd-brass), 0 18px 40px -24px var(--gd-brass);
}

[data-rt-reveal] {
  opacity: 0;
  transform: translateY(18px);
  transition: opacity 700ms var(--gd-ease), transform 900ms var(--gd-ease);
  transition-delay: calc(var(--k, 0) * 70ms);
}

[data-rt-reveal].is-visible {
  opacity: 1;
  transform: none;
}

.rt-work {
  --rt-frame: var(--gd-rule-strong);
  display: grid;
  gap: 6px;
  color: inherit;
  text-decoration: none;
}

.rt-work__art {
  position: relative;
  display: block;
  margin-bottom: 8px;
  padding: 6px;
  border: 1px solid var(--rt-frame);
  background: var(--gd-face);
  transition: border-color var(--gd-t-estado) ease, box-shadow 400ms ease;
}

.rt-work--owned .rt-work__art {
  box-shadow: inset 0 0 0 1px var(--rt-frame);
}

.rt-work__art :deep(img) {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 3 / 2;
  object-fit: cover;
}

.rt-work__badge {
  position: absolute;
  top: 14px;
  left: 14px;
  padding: 3px 8px;
  border-radius: 2px;
  background: var(--gd-ground);
  color: var(--gd-brass);
  font-size: 0.75rem;
  font-weight: 600;
}

.rt-work__name {
  font-weight: 600;
  line-height: 1.3;
  color: var(--gd-ink);
}

.rt-work__meta,
.rt-work__owned {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 0.875rem;
  color: var(--gd-ink-3);
}

.rt-work__owned {
  color: var(--gd-ink-2);
}

.rt-work__owned .pi {
  font-size: 0.8rem;
  color: var(--gd-brass);
}

.rt-empty {
  padding-top: 64px;
  color: var(--gd-ink-3);
}

/* ── anexo ── */
.rt-annex {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 380px), 1fr));
  gap: 40px clamp(40px, 6vw, 96px);
  align-items: start;
  margin-top: clamp(64px, 7vw, 96px);
  padding-top: 40px;
  border-top: 1px solid var(--gd-rule);
}

.rt-list {
  display: grid;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.rt-list li {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 4px 16px;
  padding: 10px 0;
  border-bottom: 1px solid var(--gd-rule);
}

.rt-list a {
  color: var(--gd-ink);
  font-weight: 600;
  text-decoration: none;
}

.rt-list--compact li {
  padding: 8px 0;
  font-size: 0.9375rem;
}

.rt-list--compact a {
  font-weight: 500;
  color: var(--gd-ink-2);
}

.rt-extras {
  interpolate-size: allow-keywords;
}

.rt-extras summary {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 2px 16px;
  align-items: center;
  min-height: 44px;
  padding-bottom: 14px;
  list-style: none;
  cursor: pointer;
  color: var(--gd-ink);
  font-weight: 600;
}

.rt-extras summary::-webkit-details-marker {
  display: none;
}

.rt-extras summary .rt-muted {
  grid-column: 1;
  font-weight: 400;
}

.rt-extras summary .pi {
  grid-column: 2;
  grid-row: 1 / span 2;
  color: var(--gd-ink-3);
  transition: transform 300ms var(--gd-ease);
}

.rt-extras[open] summary .pi {
  transform: rotate(180deg);
}

.rt-extras::details-content {
  block-size: 0;
  overflow: hidden;
  transition: block-size 450ms var(--gd-ease), content-visibility 450ms allow-discrete;
}

.rt-extras[open]::details-content {
  block-size: auto;
}

.rt-credit {
  margin: 64px 0 0;
  font-size: 0.8125rem;
  color: var(--gd-ink-3);
}

@media (hover: hover) {
  .rt-best__link:hover .rt-best__art,
  .rt-work:hover .rt-work__art {
    border-color: var(--gd-brass);
  }

  .rt-best__link:hover .rt-best__art :deep(img) {
    transform: scale(1.03);
  }

  .rt-list a:hover {
    text-decoration: underline;
    text-decoration-color: var(--gd-brass);
    text-underline-offset: 4px;
  }
}

.rt-best__link:focus-visible,
.rt-work:focus-visible,
.rt-list a:focus-visible {
  outline: 2px solid var(--gd-brass);
  outline-offset: 4px;
}

@keyframes rt-subir {
  from { transform: translateY(105%); }
  to { transform: none; }
}

@keyframes rt-aparecer {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: none; }
}


@media (max-width: 900px) {
  .rt-intro {
    grid-template-columns: minmax(0, 1fr);
  }

  .rt-skel__row {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .rt-hero--portrait .rt-hero__in {
    grid-template-columns: minmax(0, 1fr);
  }

  .rt-portrait {
    width: 132px;
  }

  .rt-facts > div {
    min-width: 0;
    flex: 1 1 40%;
    padding-right: 16px;
  }

  .rt-facts > div + div {
    padding-left: 16px;
  }

  .rt-facts > div:nth-child(3) {
    padding-left: 0;
    border-left: 0;
  }

  .rt-best--pair .rt-best__list {
    grid-template-columns: minmax(0, 1fr);
  }

  .rt-strip__bars {
    height: 88px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .rt-name__line,
  .rt-in,
  .rt-portrait {
    animation: none;
  }

  .rt-strip__bar,
  [data-rt-reveal] {
    transition: none;
  }

  .rt-strip__bar {
    transform: none;
  }

  [data-rt-reveal] {
    opacity: 1;
    transform: none;
  }

  .rt-extras::details-content {
    transition: none;
  }
}
</style>
