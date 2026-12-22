<template>
  <div class="cp card-world">
    <div class="cp-shell">

      <header class="cp-head">
        <h1 class="cp-title">{{ $t('comparar.titulo') }}</h1>
        <p class="cp-lead">{{ $t('comparar.entrada') }}</p>
      </header>

      <!-- la pareja: dos marcos y el & entre ellos -->
      <div class="cp-pair" :class="{ 'is-swapping': cruzando }">
        <template v-for="lado in LADOS" :key="lado">
          <section class="cp-side" :class="'cp-side--' + lado"
            :aria-label="lado === 'a' ? $t('comparar.primero') : $t('comparar.segundo')">

            <!-- cargando -->
            <div v-if="lados[lado].estado === 'cargando'" class="cp-side__skel" aria-busy="true">
              <Skeleton width="100%" height="auto" radius="2px" class="cp-side__skel-art" />
              <Skeleton width="70%" height="1.75rem" radius="2px" />
              <Skeleton width="45%" height="1rem" radius="2px" />
            </div>

            <!-- error -->
            <div v-else-if="lados[lado].estado === 'error'" class="cp-side__error" role="alert">
              <div class="cp-frame cp-frame--empty"><span class="cp-frame__hint">{{ $t('comparar.noCarga') }}</span></div>
              <div class="cp-side__actions">
                <button type="button" class="cp-btn" @click="reintentar(lado)">{{ $t('comparar.reintentar') }}</button>
                <button type="button" class="cp-btn cp-btn--quiet" @click="quitar(lado)">{{ $t('comparar.otro') }}</button>
              </div>
            </div>

            <!-- colgado -->
            <template v-else-if="lados[lado].juego && !cambiando[lado]">
              <router-link :to="'/game/' + lados[lado].juego.id" class="cp-frame" tabindex="-1" aria-hidden="true">
                <GameImage :src="lados[lado].juego.imge_url" variant="crop" alt="" width="600" height="400" eager />
              </router-link>
              <h2 class="cp-side__name">
                <router-link :to="'/game/' + lados[lado].juego.id">{{ lados[lado].juego.name }}</router-link>
              </h2>
              <p class="cp-side__meta">{{ lineaDe(lados[lado].juego) }}</p>
              <p v-if="estadoDe(lados[lado].juego.id) !== undefined" class="cp-side__owned">
                <StatusIcon v-if="estadoDe(lados[lado].juego.id)" :status="estadoDe(lados[lado].juego.id)" />
                <i v-else aria-hidden="true" class="pi pi-bookmark-fill"></i>
                {{ estadoDe(lados[lado].juego.id) ? STATUS_META[estadoDe(lados[lado].juego.id)].label : $t('comparar.enGaleria') }}
              </p>
              <button type="button" class="cp-change" @click="cambiar(lado)">
                {{ $t('comparar.cambiar') }}<span class="sr-only"> {{ lados[lado].juego.name }}</span>
              </button>
            </template>

            <!-- hueco por llenar -->
            <template v-else>
              <div class="cp-frame cp-frame--empty" aria-hidden="true">
                <span class="cp-frame__hint">{{ otro(lado) ? $t('comparar.alLado') : $t('comparar.elige') }}</span>
              </div>
              <BuscadorJuego :excluir="otroId(lado)" :enfocar="cambiando[lado] || (lado === 'b' && Boolean(otro(lado)))"
                :etiqueta="lado === 'a' ? $t('comparar.buscarPrimero') : $t('comparar.buscarSegundo')"
                @elegir="poner(lado, $event)" @cancelar="cancelar(lado)" />
              <button v-if="cambiando[lado]" type="button" class="cp-change" @click="cancelar(lado)">{{ $t('comparar.cancelar') }}</button>

              <div v-if="sugerencias.length && otro(lado)" class="cp-try">
                <p class="cp-try__title">{{ $t('comparar.prueba') }}</p>
                <ul class="cp-try__list">
                  <li v-for="juego in sugerencias" :key="juego.id">
                    <button type="button" class="cp-try__btn" @click="poner(lado, juego)">
                      <GameImage :src="juego.imge_url" variant="thumb" alt="" width="84" height="56" image-class="cp-try__thumb" />
                      <span>{{ juego.name }}</span>
                    </button>
                  </li>
                </ul>
              </div>
            </template>
          </section>

          <div v-if="lado === 'a'" class="cp-axis">
            <span class="cp-axis__amp" aria-hidden="true">&amp;</span>
            <button type="button" class="cp-swap" :disabled="!ambos" :aria-label="$t('comparar.intercambiar')" @click="intercambiar">
              <i aria-hidden="true" class="pi pi-arrow-right-arrow-left"></i>
            </button>
          </div>
        </template>
      </div>

      <template v-if="ambos">
        <!-- la version corta -->
        <section v-if="frases.length" class="cp-room" aria-labelledby="cp-short-title">
          <h2 id="cp-short-title" class="cp-h2">{{ $t('comparar.corta') }}</h2>
          <ol class="cp-lines">
            <li v-for="(frase, i) in frases" :key="frase" :style="{ '--i': i }">
              <span class="cp-lines__n" aria-hidden="true">{{ String(i + 1).padStart(2, '0') }}</span>
              <p>{{ frase }}</p>
            </li>
          </ol>
        </section>

        <!-- en cifras -->
        <section v-if="numericas.length" class="cp-room" aria-labelledby="cp-numbers-title">
          <header class="cp-room__head">
            <h2 id="cp-numbers-title" class="cp-h2">{{ $t('comparar.cifras') }}</h2>
            <p class="cp-muted">{{ $t('comparar.cifrasNota') }}</p>
          </header>

          <div ref="ledger" class="cp-ledger" :class="{ 'is-visible': ledgerVisible }">
            <div class="cp-ledger__names" aria-hidden="true">
              <span>{{ lados.a.juego.name }}</span>
              <span>{{ lados.b.juego.name }}</span>
            </div>
            <dl class="cp-ledger__rows">
              <div v-for="(fila, i) in numericas" :key="fila.clave" class="cp-row" :style="{ '--i': i }"
                :class="{ 'cp-row--neutral': fila.neutro }">
                <dt class="cp-row__label">
                  {{ fila.etiqueta }}
                  <span v-if="fila.unidad" class="cp-row__unit">{{ fila.unidad }}</span>
                </dt>
                <dd class="cp-row__val cp-row__val--a" :class="{ 'is-win': fila.gana === 'a' }">
                  <span class="sr-only">{{ lados.a.juego.name }}: </span>{{ fila.textoA || $t('comparar.sinDato') }}
                </dd>
                <dd class="cp-row__bar cp-row__bar--a" aria-hidden="true">
                  <i :class="{ 'is-win': fila.gana === 'a' }" :style="{ '--w': fila.anchoA }"></i>
                </dd>
                <dd class="cp-row__bar cp-row__bar--b" aria-hidden="true">
                  <i :class="{ 'is-win': fila.gana === 'b' }" :style="{ '--w': fila.anchoB }"></i>
                </dd>
                <dd class="cp-row__val cp-row__val--b" :class="{ 'is-win': fila.gana === 'b' }">
                  <span class="sr-only">{{ lados.b.juego.name }}: </span>{{ fila.textoB || $t('comparar.sinDato') }}
                </dd>
              </div>
            </dl>
          </div>
        </section>

        <!-- en detalle -->
        <section class="cp-room" aria-labelledby="cp-detail-title">
          <header class="cp-room__head">
            <h2 id="cp-detail-title" class="cp-h2">{{ $t('comparar.detalle') }}</h2>
            <p class="cp-muted">{{ $t('comparar.detalleNota') }}</p>
          </header>

          <table class="cp-table">
            <thead>
              <tr>
                <td></td>
                <th scope="col">{{ lados.a.juego.name }}</th>
                <th scope="col">{{ lados.b.juego.name }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="fila in textos" :key="fila.clave">
                <th scope="row">{{ fila.etiqueta }}</th>
                <td v-for="lado in LADOS" :key="lado">
                  <ul v-if="fila[lado].length" class="cp-tags" :class="{ 'cp-tags--plain': fila.clave === 'released' }">
                    <li v-for="item in fila[lado]" :key="item.texto" :class="{ 'is-shared': item.compartido }">
                      {{ item.texto }}<span v-if="item.compartido" class="sr-only">{{ $t('comparar.ambos') }}</span>
                    </li>
                  </ul>
                  <span v-else class="cp-muted">{{ $t('comparar.desconocido') }}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </section>
      </template>

      <p v-else-if="!lados.a.juego && !lados.b.juego" class="cp-empty-note">
        {{ $t('comparar.vacio') }}
      </p>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch, onMounted, onBeforeUnmount, nextTick } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Skeleton from '../Skeleton/Skeleton.vue';
import GameImage from '../Image/GameImage.vue';
import StatusIcon from '../CardWorld/StatusIcon.vue';
import BuscadorJuego from './BuscadorJuego.vue';
import { STATUS_META } from '../../utils/statusMeta.js';
import { obtenerDetalleDeJuego } from '../../services/gameDetail.js';
import { obtenerPromedioDeCalificacion } from '../../services/comment_services.js';
import { obtenerParecidos } from '../../services/recomendaciones.js';
import { obtenerListaDeFavoritos } from '../../services/favorites_area.js';
import { estadoAutenticacion } from '../../store/autenticacion.js';
import { filasNumericas, filasDeTexto, frasesResumen } from './comparar.js';
import { t } from '../../i18n';

// Comparador de dos juegos: la pareja vive en la URL (?a=ID&b=ID) para
// poder compartirla y volver a ella; las fichas se guardan por id, asi
// que intercambiar o cambiar un lado no vuelve a pedir el otro

const LADOS = ['a', 'b'];
const route = useRoute();
const router = useRouter();

const fichas = reactive(new Map());
const parecidos = reactive(new Map());
const estados = ref(new Map());
const cambiando = reactive({ a: false, b: false });
const cruzando = ref(false);
const ledger = ref(null);
const ledgerVisible = ref(false);
let observador = null;

function numero(valor) {
  const n = Number(valor);
  return Number.isInteger(n) && n > 0 ? n : null;
}

const idA = computed(() => numero(route.query.a));
const idB = computed(() => {
  const b = numero(route.query.b);
  return b && b !== idA.value ? b : null;
});

function ladoDe(id) {
  if (!id) return { estado: 'vacio', juego: null, media: null };
  const ficha = fichas.get(id);
  if (!ficha) return { estado: 'cargando', juego: null, media: null };
  return ficha;
}

const lados = computed(() => ({ a: ladoDe(idA.value), b: ladoDe(idB.value) }));
const ambos = computed(() => Boolean(lados.value.a.juego && lados.value.b.juego));

function otro(lado) {
  return lados.value[lado === 'a' ? 'b' : 'a'].juego;
}

function otroId(lado) {
  return lado === 'a' ? idB.value : idA.value;
}

const numericas = computed(() => (ambos.value
  ? filasNumericas(lados.value.a.juego, lados.value.b.juego, { media: lados.value.a.media }, { media: lados.value.b.media })
  : []));
const textos = computed(() => (ambos.value ? filasDeTexto(lados.value.a.juego, lados.value.b.juego) : []));
const frases = computed(() => (ambos.value
  ? frasesResumen(lados.value.a.juego, lados.value.b.juego, { media: lados.value.a.media }, { media: lados.value.b.media })
  : []));

// con un solo juego colgado, sus parecidos se ofrecen como pareja
const sugerencias = computed(() => {
  const solo = lados.value.a.juego && !lados.value.b.juego ? lados.value.a.juego
    : lados.value.b.juego && !lados.value.a.juego ? lados.value.b.juego : null;
  if (!solo) return [];
  return (parecidos.get(solo.id) || []).filter((j) => j.id !== solo.id).slice(0, 4);
});

function estadoDe(id) {
  return estados.value.has(id) ? estados.value.get(id) : undefined;
}

function lineaDe(juego) {
  const partes = [];
  if (juego.release_date) partes.push(juego.release_date.slice(0, 4));
  if (juego.developers && juego.developers.length) partes.push(juego.developers.map((d) => d.name).join(', '));
  return partes.join(' · ');
}

async function asegurar(id) {
  if (!id || fichas.has(id)) return;
  fichas.set(id, { estado: 'cargando', juego: null, media: null });
  try {
    const [juego, media] = await Promise.all([obtenerDetalleDeJuego(id), obtenerPromedioDeCalificacion(id)]);
    if (!juego || !juego.id) throw new Error('vacio');
    fichas.set(id, { estado: 'listo', juego, media: media && media.avg_rating ? Number(media.avg_rating) : null });
    if (!parecidos.has(id)) {
      parecidos.set(id, []);
      obtenerParecidos(id).then((lista) => parecidos.set(id, lista));
    }
  } catch (e) {
    fichas.set(id, { estado: 'error', juego: null, media: null });
  }
}

function reintentar(lado) {
  const id = lado === 'a' ? idA.value : idB.value;
  fichas.delete(id);
  asegurar(id);
}

function irA(query) {
  const limpia = {};
  if (query.a) limpia.a = String(query.a);
  if (query.b) limpia.b = String(query.b);
  router.replace({ path: '/compare', query: limpia });
}

function poner(lado, juego) {
  cambiando[lado] = false;
  irA({ a: lado === 'a' ? juego.id : idA.value, b: lado === 'b' ? juego.id : idB.value });
}

function quitar(lado) {
  irA({ a: lado === 'a' ? null : idA.value, b: lado === 'b' ? null : idB.value });
}

function cambiar(lado) {
  cambiando[lado] = true;
}

function cancelar(lado) {
  cambiando[lado] = false;
}

function intercambiar() {
  if (!ambos.value) return;
  const sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (sinMovimiento) {
    irA({ a: idB.value, b: idA.value });
    return;
  }
  // los marcos se cruzan y la URL cambia a mitad de camino
  cruzando.value = true;
  setTimeout(() => {
    irA({ a: idB.value, b: idA.value });
    setTimeout(() => { cruzando.value = false; }, 30);
  }, 260);
}

async function cargarGaleria() {
  if (!estadoAutenticacion.usuario) return;
  try {
    const datos = await obtenerListaDeFavoritos();
    const mapa = new Map();
    ((datos && datos.favorites) || []).forEach((j) => mapa.set(j.id, j.status || null));
    estados.value = mapa;
  } catch (e) { /* sin galeria se compara igual */ }
}

function observarLedger() {
  if (observador) observador.disconnect();
  if (!ledger.value) return;
  observador = new IntersectionObserver(([entrada]) => {
    if (entrada.isIntersecting) {
      ledgerVisible.value = true;
      observador.disconnect();
    }
  }, { threshold: 0.2 });
  observador.observe(ledger.value);
}

watch([idA, idB], ([a, b]) => {
  asegurar(a);
  asegurar(b);
}, { immediate: true });

watch(ambos, async (hay) => {
  ledgerVisible.value = false;
  if (!hay) return;
  await nextTick();
  observarLedger();
});

watch(() => [lados.value.a.juego, lados.value.b.juego], ([ja, jb]) => {
  document.title = ja && jb ? `Game Rank - ${ja.name} & ${jb.name}` : t('titulos.base', { pagina: t('titulos.comparar') });
});

onMounted(cargarGaleria);
onBeforeUnmount(() => { if (observador) observador.disconnect(); });
</script>

<style scoped>
.cp {
  --cp-gutter: clamp(16px, 4vw, 48px);
  padding-bottom: 140px;
}

.cp-shell {
  box-sizing: border-box;
  width: 100%;
  max-width: 1320px;
  margin: 0 auto;
  padding: 0 var(--cp-gutter);
}

.cp-muted {
  margin: 0;
  font-size: 0.9375rem;
  color: var(--gd-ink-3);
}

.cp-head {
  display: grid;
  grid-template-columns: minmax(0, auto) minmax(0, 40ch);
  align-items: end;
  justify-content: space-between;
  gap: 16px 48px;
  padding: clamp(48px, 7vw, 96px) 0 clamp(36px, 5vw, 64px);
}

.cp-title {
  margin: 0;
  font-family: var(--gd-font-display);
  font-size: clamp(2.75rem, 6vw, 5rem);
  font-weight: 400;
  line-height: 1;
  letter-spacing: -0.02em;
  color: var(--gd-ink);
}

.cp-lead {
  margin: 0;
  font-size: 1.0625rem;
  line-height: 1.55;
  color: var(--gd-ink-2);
}

.cp-h2 {
  margin: 0;
  font-family: var(--gd-font-display);
  font-size: clamp(2rem, 3.4vw, 3rem);
  font-weight: 400;
  line-height: 1.05;
  letter-spacing: -0.015em;
  color: var(--gd-ink);
}

/* ── la pareja ── */
.cp-pair {
  display: grid;
  grid-template-columns: minmax(0, 1fr) clamp(56px, 8vw, 120px) minmax(0, 1fr);
  align-items: start;
}

.cp-side {
  display: grid;
  align-content: start;
  gap: 12px;
  min-width: 0;
  transition: transform 260ms var(--gd-ease-in), opacity 260ms ease;
}

.cp-pair.is-swapping .cp-side--a {
  transform: translateX(24%);
  opacity: 0;
}

.cp-pair.is-swapping .cp-side--b {
  transform: translateX(-24%);
  opacity: 0;
}

.cp-frame {
  display: block;
  margin-bottom: 8px;
  padding: clamp(6px, 0.8vw, 12px);
  border: 1px solid var(--gd-brass);
  background: var(--gd-face);
  box-shadow: 0 28px 56px -36px rgb(0 0 0 / 0.7);
  animation: pared-bajar 900ms var(--gd-ease) both;
}

.cp-side--b .cp-frame {
  animation-delay: 90ms;
}

.cp-frame :deep(img) {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 3 / 2;
  object-fit: cover;
}

.cp-frame--empty {
  display: grid;
  place-items: center;
  aspect-ratio: 3 / 2;
  border: 1px dashed var(--gd-rule-strong);
  background: transparent;
  box-shadow: none;
  animation: none;
}

.cp-frame__hint {
  padding: 0 16px;
  font-family: var(--gd-font-display);
  font-size: clamp(1.125rem, 2vw, 1.5rem);
  color: var(--gd-ink-3);
  text-align: center;
}

.cp-side__skel {
  display: grid;
  gap: 12px;
}

.cp-side__skel-art {
  aspect-ratio: 3 / 2;
  margin-bottom: 8px;
}

.cp-side__name {
  margin: 0;
  font-family: var(--gd-font-display);
  font-size: clamp(1.375rem, 2.6vw, 2.25rem);
  font-weight: 400;
  line-height: 1.08;
  text-wrap: balance;
}

.cp-side__name a {
  color: var(--gd-ink);
  text-decoration: none;
}

.cp-side__meta,
.cp-side__owned {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin: 0;
  font-size: 0.9375rem;
  color: var(--gd-ink-3);
}

.cp-side__owned {
  color: var(--gd-ink-2);
}

.cp-side__owned .pi {
  font-size: 0.8rem;
  color: var(--gd-brass);
}

.cp-change {
  justify-self: start;
  min-height: 44px;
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

.cp-side__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.cp-btn {
  min-height: 44px;
  padding: 0 18px;
  border: 1px solid var(--gd-ink);
  border-radius: 2px;
  background: var(--gd-ink);
  color: var(--gd-ground);
  font: inherit;
  font-size: 0.9375rem;
  font-weight: 600;
  cursor: pointer;
}

.cp-btn--quiet {
  background: transparent;
  color: var(--gd-ink);
  border-color: var(--gd-rule-strong);
}

/* eje central: el & y el intercambio */
.cp-axis {
  position: relative;
  display: grid;
  justify-items: center;
  align-content: start;
  gap: 18px;
  align-self: stretch;
  padding-top: clamp(40px, 9vw, 140px);
}

.cp-axis::before {
  content: "";
  position: absolute;
  top: 0;
  bottom: 0;
  left: 50%;
  width: 1px;
  background: linear-gradient(to bottom, transparent, var(--gd-rule) 15%, var(--gd-rule) 85%, transparent);
}

.cp-axis__amp {
  position: relative;
  padding: 6px 0;
  background: var(--gd-ground);
  font-family: var(--gd-font-display);
  font-size: clamp(2.25rem, 4.5vw, 4rem);
  font-style: italic;
  line-height: 1;
  color: var(--gd-brass);
}

.cp-swap {
  position: relative;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border: 1px solid var(--gd-rule-strong);
  border-radius: 50%;
  background: var(--gd-ground);
  color: var(--gd-ink);
  cursor: pointer;
  transition: border-color var(--gd-t-estado) ease, transform 300ms var(--gd-ease);
}

.cp-swap:disabled {
  color: var(--gd-ink-3);
  cursor: default;
  opacity: 0.5;
}

.cp-swap:focus-visible,
.cp-change:focus-visible,
.cp-try__btn:focus-visible,
.cp-side__name a:focus-visible {
  outline: 2px solid var(--gd-brass);
  outline-offset: 3px;
}

/* sugerencias para el hueco */
.cp-try {
  margin-top: 12px;
}

.cp-try__title {
  margin: 0 0 8px;
  font-size: 0.8125rem;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--gd-ink-3);
}

.cp-try__list {
  display: grid;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.cp-try__btn {
  display: grid;
  grid-template-columns: 56px minmax(0, 1fr);
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 52px;
  padding: 6px 8px 6px 0;
  border: 0;
  border-bottom: 1px solid var(--gd-rule);
  background: none;
  color: var(--gd-ink-2);
  font: inherit;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
  transition: color var(--gd-t-estado) ease;
}

.cp-try__btn :deep(.cp-try__thumb) {
  display: block;
  width: 56px;
  height: 36px;
  object-fit: cover;
  border: 1px solid var(--gd-rule);
}

.cp-empty-note {
  max-width: 52ch;
  margin: clamp(48px, 6vw, 80px) auto 0;
  color: var(--gd-ink-3);
  text-align: center;
}

/* ── salas ── */
.cp-room {
  padding-top: clamp(80px, 9vw, 130px);
}

.cp-room__head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px 32px;
  margin-bottom: clamp(28px, 3vw, 40px);
}

/* la version corta: texto de sala numerado */
.cp-lines {
  display: grid;
  gap: 0;
  margin: clamp(24px, 3vw, 40px) 0 0;
  padding: 0;
  list-style: none;
  counter-reset: none;
}

.cp-lines li {
  display: grid;
  grid-template-columns: clamp(48px, 6vw, 80px) minmax(0, 1fr);
  align-items: baseline;
  gap: 16px;
  padding: 22px 0;
  border-top: 1px solid var(--gd-rule);
  animation: cp-aparecer 700ms var(--gd-ease) both;
  animation-delay: calc(var(--i) * 80ms);
}

.cp-lines__n {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--gd-brass);
  font-variant-numeric: tabular-nums;
}

.cp-lines p {
  max-width: 34ch;
  margin: 0;
  font-family: var(--gd-font-display);
  font-size: clamp(1.5rem, 2.8vw, 2.375rem);
  line-height: 1.18;
  color: var(--gd-ink);
  text-wrap: balance;
}

/* ── en cifras: filas espejo desde el centro ── */
.cp-ledger__names {
  display: flex;
  justify-content: space-between;
  gap: 24px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--gd-rule-strong);
  font-size: 0.8125rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--gd-ink-3);
}

.cp-ledger__names span:last-child {
  text-align: right;
}

.cp-ledger__rows {
  margin: 0;
}

.cp-row {
  display: grid;
  grid-template-columns: 5.5rem minmax(0, 1fr) minmax(10rem, 13rem) minmax(0, 1fr) 5.5rem;
  grid-template-areas: "va ba label bb vb";
  align-items: center;
  gap: 0 14px;
  min-height: 64px;
  border-bottom: 1px solid var(--gd-rule);
}

.cp-row__label {
  grid-area: label;
  display: grid;
  justify-items: center;
  gap: 2px;
  font-size: 0.9375rem;
  font-weight: 600;
  color: var(--gd-ink-2);
  text-align: center;
}

.cp-row__unit {
  font-size: 0.8125rem;
  font-weight: 400;
  color: var(--gd-ink-3);
}

.cp-row__val {
  margin: 0;
  font-family: var(--gd-font-display);
  font-size: 1.625rem;
  line-height: 1;
  color: var(--gd-ink-2);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.cp-row__val--a {
  grid-area: va;
}

.cp-row__val--b {
  grid-area: vb;
  text-align: right;
}

.cp-row__val.is-win {
  color: var(--gd-ink);
}

.cp-row__bar {
  display: flex;
  margin: 0;
  height: 8px;
}

.cp-row__bar--a {
  grid-area: ba;
  justify-content: flex-end;
}

.cp-row__bar--b {
  grid-area: bb;
}

.cp-row__bar i {
  display: block;
  width: calc(var(--w) * 100%);
  min-width: 2px;
  height: 100%;
  background: var(--gd-rule-strong);
  transform: scaleX(0);
  transition: transform 1000ms var(--gd-ease);
  transition-delay: calc(var(--i) * 70ms);
}

.cp-row__bar--a i {
  border-radius: 2px 0 0 2px;
  transform-origin: right;
}

.cp-row__bar--b i {
  border-radius: 0 2px 2px 0;
  transform-origin: left;
}

.cp-row__bar i.is-win {
  background: var(--gd-brass);
}

.cp-row--neutral .cp-row__bar i {
  background: var(--gd-ink-3);
}

.cp-ledger.is-visible .cp-row__bar i {
  transform: none;
}

/* ── en detalle ── */
.cp-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
}

.cp-table thead th {
  padding: 0 0 12px;
  border-bottom: 1px solid var(--gd-rule-strong);
  font-size: 0.8125rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-align: left;
  text-transform: uppercase;
  color: var(--gd-ink-3);
}

.cp-table thead td {
  width: clamp(110px, 16vw, 200px);
  border-bottom: 1px solid var(--gd-rule-strong);
}

.cp-table tbody th {
  padding: 18px 16px 18px 0;
  font-size: 0.9375rem;
  font-weight: 600;
  text-align: left;
  vertical-align: top;
  color: var(--gd-ink-3);
}

.cp-table tbody td {
  padding: 16px 16px 16px 0;
  vertical-align: top;
}

.cp-table tbody tr {
  border-bottom: 1px solid var(--gd-rule);
}

.cp-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.cp-tags li {
  padding: 4px 10px;
  border: 1px solid var(--gd-rule);
  border-radius: 2px;
  font-size: 0.9375rem;
  color: var(--gd-ink-2);
}

.cp-tags--plain li {
  padding: 4px 0;
  border: 0;
  color: var(--gd-ink);
}

.cp-tags li.is-shared {
  border-color: var(--gd-brass);
  background: color-mix(in srgb, var(--gd-brass) 12%, transparent);
  color: var(--gd-ink);
}

@media (hover: hover) {
  .cp-swap:not(:disabled):hover {
    border-color: var(--gd-brass);
    transform: rotate(180deg);
  }

  .cp-side__name a:hover {
    text-decoration: underline;
    text-decoration-color: var(--gd-brass);
    text-decoration-thickness: 1px;
    text-underline-offset: 6px;
  }

  .cp-try__btn:hover {
    color: var(--gd-ink);
  }
}


@keyframes cp-aparecer {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: none; }
}

@media (max-width: 760px) {
  .cp-head {
    grid-template-columns: minmax(0, 1fr);
  }

  .cp-pair {
    grid-template-columns: minmax(0, 1fr) 36px minmax(0, 1fr);
  }

  .cp-axis {
    padding-top: 9vw;
    gap: 10px;
  }

  .cp-axis__amp {
    font-size: 1.75rem;
  }

  .cp-swap {
    width: 36px;
    height: 36px;
  }

  .cp-side__meta,
  .cp-side__owned {
    font-size: 0.8125rem;
  }

  .cp-row {
    grid-template-columns: auto minmax(0, 1fr) minmax(0, 1fr) auto;
    grid-template-areas:
      "label label label label"
      "va ba bb vb";
    gap: 8px 10px;
    padding: 14px 0;
  }

  .cp-row__label {
    grid-template-columns: auto auto;
    justify-content: center;
    gap: 6px;
  }

  .cp-row__val {
    font-size: 1.25rem;
  }

  .cp-table thead td {
    width: 84px;
  }

  .cp-tags li {
    padding: 3px 8px;
    font-size: 0.8125rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .cp-frame,
  .cp-lines li {
    animation: none;
  }

  .cp-side,
  .cp-row__bar i {
    transition: none;
  }

  .cp-row__bar i {
    transform: none;
  }
}
</style>
