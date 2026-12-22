<template>
  <div class="nw card-world" :class="{
    'is-win': partida.estado === 'ganada', 'is-celebrating': celebrando,
    'is-loss': partida.estado === 'perdida', 'is-mourning': lamentando
  }">
    <Transition name="nw-wash">
      <span v-if="celebrando" class="nw-wash" aria-hidden="true"></span>
    </Transition>
    <Transition name="nw-wash">
      <span v-if="lamentando" class="nw-dim" aria-hidden="true"></span>
    </Transition>
    <canvas ref="lienzoConfeti" class="nw-confetti" aria-hidden="true"></canvas>

    <div class="nw-shell">

      <div v-if="cargando" class="nw-layout" aria-busy="true">
        <span class="sr-only" role="status">{{ $t('adivina.cargando') }}</span>
        <Skeleton class="nw-skel-canvas" radius="2px" />
        <div class="nw-skel-panel">
          <Skeleton width="40%" height="0.9rem" radius="2px" />
          <Skeleton width="80%" height="3rem" radius="2px" />
          <Skeleton width="100%" height="48px" radius="2px" />
        </div>
      </div>

      <div v-else-if="error" class="nw-error" role="alert">
        <h1 class="nw-title">{{ $t('adivina.titulo') }}</h1>
        <p class="nw-muted">{{ $t('adivina.errorTexto') }}</p>
        <button type="button" class="nw-btn" @click="cargar">{{ $t('adivina.reintentar') }}</button>
      </div>

      <div v-else-if="reto" class="nw-layout">

        <!-- columna del cuadro: el lienzo y, debajo, los intentos -->
        <div class="nw-col">
        <!-- el lienzo: un detalle que se aleja con cada fallo -->
        <div class="nw-stage">
          <figure class="nw-canvas" :class="{ 'is-done': terminada }">
            <div class="nw-canvas__frame">
              <img :src="imagenRawg(reto.screenshots[0], 'wide')" alt="" class="nw-canvas__img" decoding="async"
                :style="{
                  transform: 'scale(' + zoom + ')',
                  transformOrigin: (reto.focus.x * 100) + '% ' + (reto.focus.y * 100) + '%',
                  filter: desenfoque ? 'blur(' + desenfoque + 'px)' : null
                }" />
              <span class="nw-canvas__glint" aria-hidden="true"></span>
            </div>
            <figcaption class="nw-plaque" :aria-hidden="!terminada">
              <template v-if="terminada && partida.respuesta">
                <span class="nw-plaque__name">{{ partida.respuesta.name }}</span>
                <span class="nw-plaque__year">{{ (partida.respuesta.release_date || '').slice(0, 4) }}</span>
              </template>
              <template v-else>
                <span class="nw-plaque__name nw-plaque__name--hidden">{{ $t('adivina.sinTitulo') }}</span>
                <span class="nw-plaque__year">{{ zoom > 1 ? $t('adivina.detalle', { n: $n(zoom, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) }) : $t('adivina.completa') }}</span>
              </template>
            </figcaption>
          </figure>

          <figure v-if="segundaVisible" class="nw-second">
            <img :src="imagenRawg(reto.screenshots[1], 'wide')" alt="" decoding="async" />
            <figcaption class="nw-muted">{{ $t('adivina.otraVista') }}</figcaption>
          </figure>
        </div>

          <!-- intentos -->
          <section v-if="partida.intentos.length" class="nw-block nw-block--guesses" aria-labelledby="nw-guesses-title">
            <h2 id="nw-guesses-title" class="nw-h3">{{ $t('adivina.tusIntentos') }}</h2>
            <ol class="nw-guesses">
              <li v-for="(intento, i) in partida.intentos" :key="i" class="nw-guess" :class="{ 'is-right': intento.correcto }">
                <span class="nw-guess__n">{{ i + 1 }}</span>
                <span class="nw-guess__body">
                  <span class="nw-guess__name">{{ intento.pase ? $t('adivina.pasado') : intento.nombre }}</span>
                  <span v-if="intento.pista" class="nw-guess__hints">
                    <span v-if="intento.pista.target_year" class="nw-chip" :class="{ 'is-match': intento.pista.target_year === 'same' }">
                      {{ textoAño(intento.pista) }}
                    </span>
                    <span class="nw-chip" :class="{ 'is-match': intento.pista.shared_genres.length }">
                      {{ intento.pista.shared_genres.length ? $t('adivina.comparte', { lista: generosDe(intento.pista) }) : $t('adivina.sinGenero') }}
                    </span>
                    <span class="nw-chip" :class="{ 'is-match': intento.pista.same_studio }">
                      {{ intento.pista.same_studio ? $t('adivina.mismoEstudio') : $t('adivina.otroEstudio') }}
                    </span>
                  </span>
                  <span v-else-if="intento.correcto" class="nw-guess__hints"><span class="nw-chip is-match">{{ $t('adivina.correcto') }}</span></span>
                </span>
              </li>
            </ol>
          </section>
        </div>

        <!-- el panel -->
        <div class="nw-panel">
          <p class="nw-kicker">{{ $t('adivina.kicker', { n: reto.number }) }}</p>
          <h1 class="nw-title">{{ $t('adivina.titulo') }}</h1>
          <p class="nw-lead">{{ $t('adivina.entrada') }}</p>

          <ol class="nw-pips" :aria-label="$t('adivina.intentoDe', { n: Math.min(usados + 1, reto.attempts), total: reto.attempts })">
            <li v-for="n in reto.attempts" :key="n" class="nw-pip" :class="claseDePip(n - 1)"></li>
          </ol>

          <!-- jugando -->
          <template v-if="!terminada && !sinIntentos">
            <BuscadorJuego :enfocar="enfocarCampo" :excluir="idsProbados" :etiqueta="$t('adivina.tuIntento')" :placeholder="$t('adivina.escribe')" @elegir="adivinar" />
            <div class="nw-actions">
              <button type="button" class="nw-text-btn" :disabled="enviando" @click="pasar">{{ $t('adivina.pasar') }}</button>
              <button type="button" class="nw-text-btn nw-text-btn--quiet" :disabled="enviando" @click="abandonar(true)">{{ $t('adivina.rendirse') }}</button>
            </div>
          </template>
          <!-- se gastaron los intentos pero la respuesta no llego (sin red) -->
          <div v-else-if="!terminada" class="nw-actions">
            <button type="button" class="nw-btn" :disabled="enviando" @click="abandonar(false)">{{ $t('adivina.revelar') }}</button>
          </div>
          <p v-if="aviso && !terminada" class="nw-notice" role="alert">
            <i aria-hidden="true" class="pi pi-info-circle"></i>{{ aviso }}
          </p>

          <!-- terminada -->
          <div v-if="terminada" ref="resultado" class="nw-result" role="status" tabindex="-1">
            <p class="nw-result__line">{{ partida.estado === 'ganada' ? fraseVictoria : $t('adivina.era', { nombre: partida.respuesta ? partida.respuesta.name : $t('adivina.esteJuego') }) }}</p>
            <router-link v-if="partida.respuesta" :to="'/game/' + partida.respuesta.id" class="nw-text-btn">{{ $t('adivina.abrirFicha') }}</router-link>
          </div>

          <p class="sr-only" aria-live="polite">{{ anuncio }}</p>

          <!-- pistas -->
          <section class="nw-block nw-block--clues" aria-labelledby="nw-clues-title">
            <h2 id="nw-clues-title" class="nw-h3">{{ $t('adivina.pistas') }}</h2>
            <dl class="nw-clues">
              <div v-for="(pista, i) in pistas" :key="pista.clave" class="nw-clue" :class="{ 'is-open': pistaAbierta(i) }">
                <dt>{{ pista.etiqueta }}</dt>
                <dd v-if="pistaAbierta(i)">{{ pista.valor }}</dd>
                <dd v-else class="nw-clue__locked">
                  <i aria-hidden="true" class="pi pi-lock"></i>
                  {{ $t('adivina.trasIntentos', { n: i + 1 }) }}
                </dd>
              </div>
            </dl>
          </section>


          <!-- estadisticas al terminar -->
          <section v-if="terminada" class="nw-block nw-block--stats" aria-labelledby="nw-stats-title">
            <h2 id="nw-stats-title" class="nw-h3">{{ $t('adivina.historial') }}</h2>
            <dl class="nw-stats">
              <div><dt>{{ $t('adivina.jugadas') }}</dt><dd>{{ $n(stats.jugadas) }}</dd></div>
              <div><dt>{{ $t('adivina.ganadas') }}</dt><dd>{{ $t('adivina.pct', { n: stats.jugadas ? Math.round(stats.ganadas * 100 / stats.jugadas) : 0 }) }}</dd></div>
              <div><dt>{{ $t('adivina.racha') }}</dt><dd>{{ $n(stats.racha) }}</dd></div>
              <div><dt>{{ $t('adivina.mejorRacha') }}</dt><dd>{{ $n(stats.mejorRacha) }}</dd></div>
            </dl>
            <ol class="nw-dist" :aria-label="$t('adivina.reparto')">
              <li v-for="(cuenta, i) in stats.reparto" :key="i" :class="{ 'is-today': partida.estado === 'ganada' && usados === i + 1 }">
                <span class="nw-dist__n">{{ i + 1 }}</span>
                <span class="nw-dist__bar" :style="{ '--w': cuenta / maxReparto }"><span>{{ cuenta }}</span></span>
              </li>
            </ol>
            <p v-if="hoyEnGameRank" class="nw-next">{{ $t('adivina.hoy') }} <strong class="nw-tabular">{{ hoyEnGameRank }}</strong></p>
            <p class="nw-next">{{ $t('adivina.siguiente') }} <strong class="nw-tabular">{{ cuentaAtras }}</strong></p>
            <button type="button" class="nw-btn nw-btn--quiet" @click="copiar"><EtiquetaCopiado :hecho="copiado" :texto="$t('adivina.copiar')" :texto-hecho="$t('adivina.copiado')" /></button>
          </section>
        </div>

        <!-- resumen al terminar: la victoria o la derrota -->
        <dialog ref="modal" class="nw-modal" :class="{ 'is-closing': cerrando, 'nw-modal--loss': partida.estado === 'perdida' }"
          aria-labelledby="nw-modal-title" @cancel.prevent="cerrarModal" @close="modalAbierto = false" @click="clicEnFondo">
          <div class="nw-modal__inner">
            <button type="button" class="nw-modal__close" :aria-label="$t('adivina.cerrar')" @click="cerrarModal">
              <i aria-hidden="true" class="pi pi-times"></i>
            </button>

            <p class="nw-modal__kicker">{{ $t('adivina.kicker', { n: reto.number }) }} · {{ etiquetaFinal }}</p>
            <h2 id="nw-modal-title" class="nw-modal__title">{{ partida.estado === 'ganada' ? fraseVictoria : $t('adivina.noEstaVez') }}</h2>

            <figure v-if="partida.respuesta && partida.estado === 'ganada'" class="nw-modal__work">
              <img v-if="partida.respuesta.imge_url" :src="imagenRawg(partida.respuesta.imge_url, 'crop')" alt="" decoding="async" />
              <figcaption>
                <span class="nw-modal__name">{{ partida.respuesta.name }}</span>
                <span class="nw-modal__year">{{ (partida.respuesta.release_date || '').slice(0, 4) }}</span>
              </figcaption>
            </figure>

            <ol v-if="partida.intentos.length" class="nw-trail" :aria-label="$t('adivina.tusIntentos')">
              <li v-for="(intento, i) in partida.intentos" :key="i" :style="{ '--i': i }"
                :class="intento.correcto ? 'is-right' : intento.pase ? 'is-pass' : 'is-wrong'">
                <span class="nw-trail__mark" aria-hidden="true">
                  <i class="pi" :class="intento.correcto ? 'pi-check' : intento.pase ? 'pi-minus' : 'pi-times'"></i>
                </span>
                <span class="nw-trail__body">
                  <span class="nw-trail__name">
                    <span class="sr-only">{{ intento.correcto ? $t('adivina.aciertoSr') : intento.pase ? '' : $t('adivina.falloSr') }}</span>{{ intento.pase ? $t('adivina.pasado') : intento.nombre }}
                  </span>
                  <span v-if="intento.pista" class="nw-trail__hint">
                    {{ textoAño(intento.pista) }} · {{ intento.pista.shared_genres.length ? $t('adivina.comparteMin', { lista: generosDe(intento.pista) }) : $t('adivina.sinGeneroMin') }} · {{ intento.pista.same_studio ? $t('adivina.mismoEstudioMin') : $t('adivina.otroEstudioMin') }}
                  </span>
                  <span v-else-if="intento.correcto" class="nw-trail__hint">{{ $t('adivina.intentoDe', { n: i + 1, total: reto.attempts }) }}</span>
                </span>
              </li>
            </ol>

            <!-- en la derrota la respuesta se descubre al final, tras los fallos -->
            <figure v-if="partida.respuesta && partida.estado === 'perdida'" class="nw-modal__work nw-modal__work--reveal"
              :style="{ '--n': partida.intentos.length }">
              <img v-if="partida.respuesta.imge_url" :src="imagenRawg(partida.respuesta.imge_url, 'crop')" alt="" decoding="async" />
              <figcaption>
                <span class="nw-modal__label">{{ $t('adivina.respuesta') }}</span>
                <span class="nw-modal__name">{{ partida.respuesta.name }}</span>
                <span class="nw-modal__year">{{ (partida.respuesta.release_date || '').slice(0, 4) }}</span>
              </figcaption>
            </figure>

            <div class="nw-modal__foot" :style="{ '--n': partida.intentos.length + (partida.estado === 'perdida' ? 3 : 0) }">
              <p class="nw-modal__streak">
                {{ partida.estado === 'perdida' ? $t('adivina.rachaPerdida') : $t('adivina.racha') }}
                <strong v-if="partida.estado === 'ganada'" class="nw-tabular">{{ stats.racha }}</strong>
                <span aria-hidden="true">·</span>
                {{ $t('adivina.mejor') }} <strong class="nw-tabular">{{ stats.mejorRacha }}</strong>
              </p>
              <div class="nw-modal__actions">
                <button type="button" class="nw-btn nw-btn--quiet" @click="copiar"><EtiquetaCopiado :hecho="copiado" :texto="$t('adivina.copiar')" :texto-hecho="$t('adivina.copiado')" /></button>
                <router-link v-if="partida.respuesta" :to="'/game/' + partida.respuesta.id" class="nw-btn">{{ $t('adivina.abrirFicha') }}</router-link>
              </div>
            </div>
          </div>
        </dialog>
      </div>
    </div>
  </div>
</template>

<script setup>
import { cerrarConAtras } from '../../utils/atras.js';
import { computed, ref, nextTick, onMounted, onBeforeUnmount } from 'vue';
import Skeleton from '../Skeleton/Skeleton.vue';
import BuscadorJuego from '../Comparador/BuscadorJuego.vue';
import EtiquetaCopiado from '../CardWorld/EtiquetaCopiado.vue';
import { imagenRawg } from '../../utils/rawgImagen.js';
import { obtenerReto, enviarIntento, enviarPase, rendirse } from '../../services/talDia.js';
import { fechaISO } from '../Home/peticionesHome.js';
import { partidaVacia, estadisticasVacias, partidaDesdeServidor, estadisticasDesdeServidor, olvidarPartidasLocales } from './partida.js';
import { lanzarConfeti } from './confeti.js';
import { t, datoRawg } from '../../i18n';

// "Name the work": reto diario de adivinar un juego por un detalle

const ZOOM = [5, 4, 3, 2.2, 1.5, 1];
const DESENFOQUE = [3, 2, 1, 0, 0, 0];

const fecha = fechaISO(new Date());
const reto = ref(null);
const cargando = ref(true);
const error = ref(false);
const enviando = ref(false);
const anuncio = ref('');
const copiado = ref(false);
let copiadoReloj = 0;
const ahora = ref(Date.now());
const partida = ref(partidaVacia());
const stats = ref(estadisticasVacias());
// en tactil el teclado taparia el cuadro nada mas entrar
const enfocarCampo = typeof window !== 'undefined' && window.matchMedia('(pointer: fine) and (min-width: 901px)').matches;
let reloj = null;

const usados = computed(() => partida.value.intentos.length);
const aviso = ref('');
const idsProbados = computed(() => partida.value.intentos.filter((i) => i.id).map((i) => i.id));
const sinIntentos = computed(() => reto.value && usados.value >= reto.value.attempts);
const etiquetaFinal = computed(() => {
  if (partida.value.estado === 'ganada') return t('adivina.final.ganada');
  return partida.value.rendida ? t('adivina.final.rendida') : t('adivina.final.perdida');
});

const terminada = computed(() => partida.value.estado !== 'jugando');
const fallos = computed(() => partida.value.intentos.filter((i) => !i.correcto).length);

const zoom = computed(() => (terminada.value ? 1 : ZOOM[Math.min(fallos.value, ZOOM.length - 1)]));
const desenfoque = computed(() => (terminada.value ? 0 : DESENFOQUE[Math.min(fallos.value, DESENFOQUE.length - 1)]));
const segundaVisible = computed(() => reto.value && reto.value.screenshots[1] && (terminada.value || fallos.value >= 5));

const pistas = computed(() => {
  const c = reto.value ? reto.value.clues : {};
  return [
    { clave: 'year', etiqueta: t('adivina.pista.salida'), valor: c.year || t('adivina.pista.desconocido') },
    { clave: 'genres', etiqueta: t('adivina.pista.generos'), valor: (c.genres || []).map((g) => datoRawg('generos', g)).join(', ') || t('adivina.pista.desconocido') },
    { clave: 'platforms', etiqueta: t('adivina.pista.plataformas'), valor: c.platforms ? t('adivina.pista.enPlataformas', { n: c.platforms }) : t('adivina.pista.desconocido') },
    { clave: 'studio', etiqueta: t('adivina.pista.estudio'), valor: (c.developers || []).join(', ') || t('adivina.pista.desconocido') },
    { clave: 'view', etiqueta: t('adivina.pista.otraVista'), valor: t('adivina.pista.junto') },
  ];
});

function generosDe(pista) {
  return pista.shared_genres.map((g) => datoRawg('generos', g)).join(', ');
}

function pistaAbierta(i) {
  return terminada.value || fallos.value > i;
}

function claseDePip(i) {
  const intento = partida.value.intentos[i];
  if (intento) return intento.correcto ? 'is-right' : intento.pase ? 'is-pass' : 'is-wrong';
  if (!terminada.value && i === usados.value) return 'is-current';
  return '';
}

const fraseVictoria = computed(() => {
  const n = usados.value;
  if (n === 1) return t('adivina.victoria1');
  return t('adivina.victoria', { n });
});

// cifras de todos los jugadores de hoy, sin nombres; con uno solo seria
// el propio jugador y no dice nada
const hoyEnGameRank = computed(() => {
  const hoy = stats.value.hoy;
  if (!hoy || hoy.players < 2) return '';
  return t('adivina.hoyCifras', { n: hoy.players, pct: Math.round(hoy.solved * 100 / hoy.players) });
});

const maxReparto = computed(() => Math.max(1, ...stats.value.reparto));

const cuentaAtras = computed(() => {
  const manana = new Date(ahora.value);
  manana.setHours(24, 0, 0, 0);
  const s = Math.max(0, Math.floor((manana - ahora.value) / 1000));
  const h = String(Math.floor(s / 3600)).padStart(2, '0');
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const seg = String(s % 60).padStart(2, '0');
  return h + ':' + m + ':' + seg;
});

function textoAño(pista) {
  if (pista.target_year === 'same') return t('adivina.mismoAnio', { anio: pista.year });
  if (pista.target_year === 'earlier') return t('adivina.anterior', { anio: pista.year });
  return t('adivina.posterior', { anio: pista.year });
}

// el servidor devuelve la partida y las estadisticas al dia con cada jugada
function aplicar(r) {
  partida.value = partidaDesdeServidor(r.play);
  stats.value = estadisticasDesdeServidor(r.stats);
}

function alTerminar() {
  const ganada = partida.value.estado === 'ganada';
  const respuesta = partida.value.respuesta;
  anuncio.value = ganada ? t('adivina.anuncioGana', { frase: fraseVictoria.value }) : t('adivina.anuncioPierde', { nombre: respuesta ? respuesta.name : '' });
  if (ganada) celebrar();
  else lamentar();
}

// una jugada rechazada (409) suele ser una partida avanzada en otro
// dispositivo: se recoge el estado real
async function sincronizar() {
  try {
    const r = await obtenerReto(fecha);
    reto.value = r;
    aplicar(r);
  } catch (e) { /* se queda lo que habia */ }
}

async function jugar(peticion, textoFallo) {
  aviso.value = '';
  enviando.value = true;
  let r;
  try {
    r = await peticion();
  } catch (e) {
    enviando.value = false;
    if (e.response && e.response.status === 409) {
      aviso.value = t('adivina.noContada');
      await sincronizar();
    } else {
      aviso.value = textoFallo;
    }
    return null;
  }
  const estabaTerminada = terminada.value;
  aplicar(r);
  enviando.value = false;
  if (!estabaTerminada && terminada.value) alTerminar();
  return r;
}

// ── la victoria: velo verde, confeti y, cuando el cuadro ya se ha
// alejado del todo, el resumen en un modal ──
const lienzoConfeti = ref(null);
const modal = ref(null);
const resultado = ref(null);
const celebrando = ref(false);
const lamentando = ref(false);
const cerrando = ref(false);
let detenerConfeti = null;
let temporizadores = [];

function sinMovimiento() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function celebrar() {
  celebrando.value = true;
  const quieto = sinMovimiento();
  if (!quieto && lienzoConfeti.value) detenerConfeti = lanzarConfeti(lienzoConfeti.value);
  temporizadores.push(setTimeout(async () => {
    await nextTick();
    abrirModal();
  }, quieto ? 200 : 1350));
}

// la derrota: se apagan las luces, el cuadro vuelve del gris a la vista
// completa y el resumen llega algo despues, sin confeti
function lamentar() {
  lamentando.value = true;
  temporizadores.push(setTimeout(async () => {
    await nextTick();
    abrirModal();
  }, sinMovimiento() ? 200 : 1700));
}

const modalAbierto = ref(false);
cerrarConAtras(() => modalAbierto.value, () => cerrarModal());

function abrirModal() {
  if (!modal.value || modal.value.open) return;
  modal.value.showModal();
  modalAbierto.value = true;
}

function cerrarModal() {
  if (!modal.value || !modal.value.open || cerrando.value) return;
  const terminarCierre = () => {
    cerrando.value = false;
    modal.value.close();
    celebrando.value = false;
    lamentando.value = false;
    if (resultado.value) resultado.value.focus();
  };
  if (sinMovimiento()) {
    terminarCierre();
    return;
  }
  cerrando.value = true;
  temporizadores.push(setTimeout(terminarCierre, 340));
}

// un clic en el fondo oscurecido (fuera de la caja) tambien cierra
function clicEnFondo(evento) {
  if (evento.target !== modal.value) return;
  const r = modal.value.getBoundingClientRect();
  const dentro = evento.clientX >= r.left && evento.clientX <= r.right && evento.clientY >= r.top && evento.clientY <= r.bottom;
  if (!dentro) cerrarModal();
}

async function adivinar(juego) {
  if (terminada.value || enviando.value || sinIntentos.value) return;
  if (partida.value.intentos.some((i) => i.id === juego.id)) {
    aviso.value = t('adivina.yaProbado', { nombre: juego.name });
    return;
  }
  const r = await jugar(() => enviarIntento(fecha, juego.id), t('adivina.falloIntento'));
  if (r && !terminada.value) anuncio.value = t('adivina.noEs', { nombre: juego.name });
}

async function pasar() {
  if (terminada.value || enviando.value || sinIntentos.value) return;
  const r = await jugar(() => enviarPase(fecha), t('adivina.falloPase'));
  if (r && !terminada.value) anuncio.value = t('adivina.pasadoAnuncio');
}

// porRendicion: el jugador pulso "Give up"; si no, solo pide ver la respuesta
async function abandonar(porRendicion) {
  if (terminada.value || enviando.value) return;
  await jugar(() => rendirse(fecha, porRendicion === true), t('adivina.falloRevelar'));
}

async function copiar() {
  const marcas = partida.value.intentos.map((i) => (i.correcto ? 'X' : i.pase ? '-' : 'o')).join('');
  const texto = t('adivina.textoCopiado', {
    n: reto.value.number,
    marcador: (partida.value.estado === 'ganada' ? usados.value : 'X') + '/' + reto.value.attempts,
    marcas,
  });
  try {
    await navigator.clipboard.writeText(texto);
    copiado.value = true;
    clearTimeout(copiadoReloj);
    copiadoReloj = setTimeout(() => { copiado.value = false; }, 2000);
  } catch (e) { /* sin permiso de portapapeles no pasa nada */ }
}

async function cargar() {
  cargando.value = true;
  error.value = false;
  try {
    const r = await obtenerReto(fecha);
    reto.value = r;
    aplicar(r);
  } catch (e) {
    error.value = true;
  } finally {
    cargando.value = false;
  }
}

onMounted(() => {
  olvidarPartidasLocales();
  cargar();
  reloj = setInterval(() => { ahora.value = Date.now(); }, 1000);
});
onBeforeUnmount(() => {
  clearInterval(reloj);
  temporizadores.forEach(clearTimeout);
  clearTimeout(copiadoReloj);
  if (detenerConfeti) detenerConfeti();
});
</script>

<style scoped>
.nw {
  --nw-gutter: clamp(16px, 4vw, 48px);
  --nw-win: #2F6B45;
  --nw-win-wash: rgb(47 107 69 / 0.16);
  --nw-scrim: rgb(18 22 18 / 0.38);
  --nw-dim: rgb(28 20 16 / 0.34);
  padding-bottom: 140px;
}

[data-theme="dark"] .nw {
  --nw-win: #86C99C;
  --nw-win-wash: rgb(110 190 140 / 0.14);
  --nw-scrim: rgb(6 9 7 / 0.62);
  --nw-dim: rgb(0 0 0 / 0.6);
}

/* ── la derrota: se apagan las luces de la sala ── */
.nw-dim {
  position: fixed;
  inset: 0;
  z-index: 900;
  pointer-events: none;
  background: radial-gradient(ellipse 75% 65% at 50% 42%, transparent 30%, var(--nw-dim) 100%);
  opacity: 0.8;
  animation: nw-apagar 1500ms ease both;
}

/* el cuadro vuelve del gris mientras se aleja hasta la vista completa */
.nw.is-mourning .nw-canvas__img {
  animation: nw-luto 2600ms ease both;
}

.nw.is-loss .nw-canvas__frame {
  outline-color: color-mix(in srgb, var(--gd-danger) 70%, transparent);
  transition: outline-color 600ms ease;
}

.nw.is-mourning .nw-canvas__frame {
  animation: nw-sacudida 520ms 120ms cubic-bezier(0.36, 0.07, 0.19, 0.97) both;
}

/* aviso visible bajo el campo (repetido, sin red) */
.nw-notice {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin: -4px 0 0;
  padding: 10px 14px;
  border-left: 2px solid var(--gd-danger);
  background: color-mix(in srgb, var(--gd-danger) 8%, transparent);
  color: var(--gd-ink);
  font-size: 0.9375rem;
  animation: nw-aparecer 400ms var(--gd-ease) both;
}

.nw-notice .pi {
  color: var(--gd-danger);
  font-size: 0.875rem;
}

/* ── la victoria ── */
.nw-wash {
  position: fixed;
  inset: 0;
  z-index: 900;
  pointer-events: none;
  background:
    radial-gradient(120% 75% at 50% -10%, var(--nw-win-wash), transparent 70%),
    linear-gradient(var(--nw-win-wash), var(--nw-win-wash));
  background-size: 100% 100%, 100% 100%;
  opacity: 0.5;
  animation: nw-impacto 1600ms var(--gd-ease) both;
}

.nw-wash-leave-active {
  transition: opacity 900ms ease;
}

.nw-wash-leave-to {
  opacity: 0;
}

.nw-confetti {
  position: fixed;
  inset: 0;
  z-index: 901;
  width: 100vw;
  height: 100vh;
  pointer-events: none;
}

.nw.is-win .nw-canvas__frame {
  outline-color: var(--nw-win);
  transition: outline-color 600ms ease;
}

.nw.is-celebrating .nw-canvas__frame {
  animation: nw-anillo 1400ms 200ms ease-out both;
}

.nw.is-win .nw-pip.is-right {
  background-color: var(--nw-win);
}

.nw.is-win .nw-guess.is-right .nw-guess__n {
  color: var(--nw-win);
}

.nw.is-win .nw-result__line {
  color: var(--nw-win);
}

.nw-result:focus {
  outline: none;
}

/* el modal: una cartela que se descuelga sobre la sala */
.nw-modal {
  --nw-accent: var(--nw-win);
  box-sizing: border-box;
  width: min(560px, calc(100vw - 24px));
  max-width: none;
  max-height: min(88dvh, 860px);
  margin: auto;
  padding: 0;
  overflow: hidden;
  border: clamp(6px, 1.2vw, 10px) solid var(--gd-face);
  border-radius: 2px;
  outline: 1px solid var(--nw-accent);
  background: var(--gd-ground);
  color: var(--gd-ink);
  box-shadow: 0 70px 140px -50px rgb(0 0 0 / 0.75), 0 0 0 1px rgb(0 0 0 / 0.08);
}

.nw-modal[open] {
  display: flex;
  flex-direction: column;
  animation: nw-modal-entra 820ms var(--gd-ease) both;
}

.nw-modal[open]::backdrop {
  background: var(--nw-scrim);
  backdrop-filter: blur(6px) saturate(0.85);
  animation: nw-fondo-entra 520ms ease both;
}

.nw-modal.is-closing {
  animation: nw-modal-sale 320ms var(--gd-ease-in) both;
}

.nw-modal.is-closing::backdrop {
  animation: nw-fondo-sale 340ms ease both;
}

.nw-modal__inner {
  position: relative;
  display: grid;
  gap: 18px;
  flex: 1 1 auto;
  min-height: 0;
  box-sizing: border-box;
  overflow-y: auto;
  padding: clamp(24px, 5vw, 40px);
  overscroll-behavior: contain;
}

/* una linea verde que se dibuja de lado a lado al abrir */
.nw-modal__inner::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: var(--nw-accent);
  transform-origin: left;
  animation: nw-trazo 900ms 260ms var(--gd-ease) both;
}

.nw-modal__close {
  position: absolute;
  /* el kicker y el titulo entran con animacion y forman su propia capa:
     sin esto, en movil tapaban la cruz y el toque no la alcanzaba */
  z-index: 2;
  top: 10px;
  right: 10px;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 50%;
  background: none;
  color: var(--gd-ink-2);
  cursor: pointer;
  transition: color var(--gd-t-estado) ease, border-color var(--gd-t-estado) ease, transform 400ms var(--gd-ease);
}

@media (hover: hover) and (pointer: fine) {
  .nw-modal__close:hover {
    color: var(--gd-ink);
    border-color: var(--gd-rule-strong);
    transform: rotate(90deg);
  }
}

.nw-modal__close:focus-visible {
  outline: 2px solid var(--nw-accent);
  outline-offset: 2px;
}

.nw-modal__kicker {
  margin: 0;
  padding-right: 48px;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--nw-accent);
  animation: nw-aparecer 600ms 180ms var(--gd-ease) both;
}

.nw-modal__title {
  margin: -8px 0 0;
  font-family: var(--gd-font-display);
  font-size: clamp(2.5rem, 7vw, 3.5rem);
  font-weight: 400;
  line-height: 1;
  letter-spacing: -0.02em;
  color: var(--gd-ink);
  animation: nw-aparecer 700ms 240ms var(--gd-ease) both;
}

.nw-modal__work {
  display: grid;
  grid-template-columns: 72px minmax(0, 1fr);
  align-items: center;
  gap: 16px;
  margin: 0;
  padding: 14px 0;
  border-top: 1px solid var(--gd-rule);
  border-bottom: 1px solid var(--gd-rule);
  animation: nw-aparecer 700ms 320ms var(--gd-ease) both;
}

.nw-modal__work img {
  display: block;
  width: 72px;
  height: 96px;
  object-fit: cover;
  border: 3px solid var(--gd-face);
  outline: 1px solid var(--nw-accent);
}

.nw-modal__work figcaption {
  display: grid;
  gap: 4px;
  min-width: 0;
}

.nw-modal__name {
  font-family: var(--gd-font-display);
  font-size: 1.5rem;
  line-height: 1.15;
  color: var(--gd-ink);
}

.nw-modal__year {
  font-size: 0.875rem;
  color: var(--gd-ink-3);
  font-variant-numeric: tabular-nums;
}

/* el recorrido: los fallos uno a uno y, al final, el acierto */
.nw-trail {
  display: grid;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.nw-trail li {
  position: relative;
  display: grid;
  grid-template-columns: 28px minmax(0, 1fr);
  align-items: start;
  gap: 12px;
  padding: 10px 12px 10px 8px;
  border-radius: 2px;
  isolation: isolate;
  animation: nw-fila 560ms var(--gd-ease) both;
  animation-delay: calc(420ms + var(--i) * 90ms);
}

.nw-trail li.is-right {
  animation-delay: calc(560ms + var(--i) * 90ms);
}

/* el fondo verde del acierto entra barriendo desde la izquierda */
.nw-trail li.is-right::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: 2px;
  background: color-mix(in srgb, var(--nw-accent) 14%, transparent);
  box-shadow: inset 2px 0 0 var(--nw-accent);
  transform-origin: left;
  animation: nw-trazo 700ms var(--gd-ease) both;
  animation-delay: calc(760ms + var(--i) * 90ms);
}

.nw-trail__mark {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  margin-top: 1px;
  border: 1px solid var(--gd-rule-strong);
  border-radius: 50%;
  color: var(--gd-ink-3);
  font-size: 0.625rem;
}

.nw-trail li.is-wrong .nw-trail__mark {
  border-color: color-mix(in srgb, var(--gd-danger) 60%, transparent);
  color: var(--gd-danger);
}

.nw-trail li.is-right .nw-trail__mark {
  border-color: var(--nw-accent);
  background: var(--nw-accent);
  color: var(--gd-ground);
  animation: nw-sello 600ms var(--gd-ease) both;
  animation-delay: calc(900ms + var(--i) * 90ms);
}

.nw-trail__body {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.nw-trail__name {
  font-weight: 600;
  color: var(--gd-ink-2);
}

.nw-trail li.is-right .nw-trail__name {
  color: var(--gd-ink);
}

.nw-trail__hint {
  font-size: 0.8125rem;
  color: var(--gd-ink-3);
}

.nw-modal__foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 14px 20px;
  padding-top: 18px;
  border-top: 1px solid var(--gd-rule);
  animation: nw-aparecer 700ms calc(700ms + var(--n, 3) * 90ms) var(--gd-ease) both;
}

.nw-modal__streak {
  display: flex;
  align-items: baseline;
  gap: 6px;
  margin: 0;
  color: var(--gd-ink-3);
}

.nw-modal__streak strong {
  color: var(--gd-ink);
}

.nw-modal__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.nw-modal__actions .nw-btn {
  display: inline-flex;
  align-items: center;
  text-decoration: none;
}

/* en la derrota el acento es el rojo de la casa y la caja entra cayendo,
   mas pesada, en vez de subir */
.nw-modal--loss {
  --nw-accent: var(--gd-danger);
}

.nw-modal--loss[open] {
  animation: nw-modal-cae 900ms var(--gd-ease) both;
}

.nw-modal__label {
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--gd-ink-3);
}

/* la respuesta se descubre como un telon que sube */
.nw-modal__work--reveal {
  border-bottom: 0;
  animation-delay: calc(520ms + var(--n, 3) * 90ms);
}

.nw-modal__work--reveal img {
  animation: nw-telon 1100ms var(--gd-ease) both;
  animation-delay: calc(700ms + var(--n, 3) * 90ms);
}

.nw-modal__work--reveal figcaption {
  animation: nw-aparecer 700ms var(--gd-ease) both;
  animation-delay: calc(1000ms + var(--n, 3) * 90ms);
}

@keyframes nw-apagar {
  0% { opacity: 0; }
  45% { opacity: 1; }
  100% { opacity: 0.8; }
}

@keyframes nw-luto {
  0% { filter: grayscale(1) brightness(0.55); }
  35% { filter: grayscale(1) brightness(0.55); }
  100% { filter: grayscale(0) brightness(1); }
}

@keyframes nw-sacudida {
  10%, 90% { transform: translateX(-1px); }
  20%, 80% { transform: translateX(3px); }
  30%, 50%, 70% { transform: translateX(-5px); }
  40%, 60% { transform: translateX(5px); }
}

@keyframes nw-modal-cae {
  0% { opacity: 0; transform: translateY(-36px) scale(1.03); }
  60% { opacity: 1; }
  100% { opacity: 1; transform: none; }
}

@keyframes nw-telon {
  from { clip-path: inset(0 0 100% 0); filter: brightness(0.4); }
  to { clip-path: inset(0 0 0 0); filter: none; }
}

@keyframes nw-impacto {
  0% { opacity: 0; }
  22% { opacity: 1; }
  100% { opacity: 0.5; }
}

@keyframes nw-anillo {
  0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--nw-win) 55%, transparent), 0 40px 80px -48px rgb(0 0 0 / 0.8); }
  100% { box-shadow: 0 0 0 22px transparent, 0 40px 80px -48px rgb(0 0 0 / 0.8); }
}

@keyframes nw-modal-entra {
  0% { opacity: 0; transform: translateY(48px) scale(0.94) rotate(-0.6deg); }
  55% { opacity: 1; }
  100% { opacity: 1; transform: none; }
}

@keyframes nw-modal-sale {
  to { opacity: 0; transform: translateY(24px) scale(0.97); }
}

@keyframes nw-fondo-entra {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes nw-fondo-sale {
  from { opacity: 1; }
  to { opacity: 0; }
}

@keyframes nw-trazo {
  from { transform: scaleX(0); }
  to { transform: scaleX(1); }
}

@keyframes nw-fila {
  from { opacity: 0; transform: translateX(-14px); }
  to { opacity: 1; transform: none; }
}

@keyframes nw-sello {
  0% { transform: scale(0.4); }
  60% { transform: scale(1.18); }
  100% { transform: scale(1); }
}

.nw-shell {
  box-sizing: border-box;
  width: 100%;
  max-width: 1320px;
  margin: 0 auto;
  padding: clamp(40px, 6vw, 80px) var(--nw-gutter) 0;
}

.nw-muted {
  margin: 0;
  font-size: 0.9375rem;
  color: var(--gd-ink-3);
}

.nw-tabular {
  font-variant-numeric: tabular-nums;
}

.nw-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
  gap: clamp(32px, 5vw, 72px);
  align-items: start;
}

.nw-skel-canvas {
  aspect-ratio: 3 / 2;
}

.nw-skel-panel {
  display: grid;
  gap: 18px;
}

.nw-error {
  display: grid;
  gap: 16px;
  justify-items: start;
}

/* ── el lienzo ── */
.nw-col {
  display: grid;
  gap: 32px;
  align-content: start;
  min-width: 0;
}

.nw-stage {
  display: grid;
  gap: 24px;
}

.nw-canvas {
  margin: 0;
}

.nw-canvas__frame {
  position: relative;
  overflow: hidden;
  aspect-ratio: 3 / 2;
  border: clamp(8px, 1vw, 14px) solid var(--gd-face);
  outline: 1px solid var(--gd-brass);
  background: var(--gd-face);
  box-shadow: 0 40px 80px -48px rgb(0 0 0 / 0.8);
}

.nw-canvas__img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 1200ms var(--gd-ease), filter 900ms ease;
  will-change: transform;
}

/* al acertar, un brillo cruza el cristal */
.nw-canvas__glint {
  position: absolute;
  inset: 0;
  background: linear-gradient(105deg, transparent 35%, color-mix(in srgb, var(--gd-brass) 35%, transparent) 50%, transparent 65%);
  transform: translateX(-110%);
  pointer-events: none;
}

.nw-canvas.is-done .nw-canvas__glint {
  animation: nw-brillo 1.4s 0.6s var(--gd-ease) both;
}

.nw-plaque {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid var(--gd-rule);
}

.nw-plaque__name {
  font-family: var(--gd-font-display);
  font-size: clamp(1.5rem, 2.6vw, 2.25rem);
  line-height: 1.1;
  color: var(--gd-ink);
  animation: nw-aparecer 700ms var(--gd-ease) both;
}

.nw-plaque__name--hidden {
  font-style: italic;
  color: var(--gd-ink-3);
  animation: none;
}

.nw-plaque__year {
  flex-shrink: 0;
  font-size: 0.9375rem;
  color: var(--gd-ink-3);
  font-variant-numeric: tabular-nums;
}

.nw-second {
  display: grid;
  gap: 8px;
  width: min(320px, 60%);
  margin: 0;
  animation: pared-bajar 900ms var(--gd-ease) both;
}

.nw-second img {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 9;
  object-fit: cover;
  border: 6px solid var(--gd-face);
  outline: 1px solid var(--gd-rule-strong);
}

/* ── panel ── */
.nw-panel {
  display: grid;
  gap: 20px;
  min-width: 0;
}

.nw-kicker {
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--gd-brass);
}

.nw-title {
  margin: 0;
  font-family: var(--gd-font-display);
  font-size: clamp(2.75rem, 5.5vw, 4.5rem);
  font-weight: 400;
  line-height: 1;
  letter-spacing: -0.02em;
  color: var(--gd-ink);
}

.nw-lead {
  margin: 0;
  max-width: 44ch;
  font-size: 1.0625rem;
  line-height: 1.55;
  color: var(--gd-ink-2);
}

.nw-pips {
  display: flex;
  gap: 6px;
  margin: 4px 0 0;
  padding: 0;
  list-style: none;
}

.nw-pip {
  flex: 1;
  max-width: 48px;
  height: 6px;
  border-radius: 1px;
  background: var(--gd-rule);
  transition: background-color 300ms ease;
}

.nw-pip.is-current {
  background: color-mix(in srgb, var(--gd-brass) 55%, var(--gd-rule));
}

.nw-pip.is-wrong {
  background: var(--gd-danger);
}

.nw-pip.is-pass {
  background: var(--gd-ink-3);
}

.nw-pip.is-right {
  background: var(--gd-brass);
}

.nw-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 24px;
  margin-top: -6px;
}

.nw-text-btn {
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

.nw-text-btn--quiet {
  color: var(--gd-ink-3);
  text-decoration-color: var(--gd-rule-strong);
}

.nw-text-btn:disabled {
  opacity: 0.5;
  cursor: default;
}

.nw-btn {
  justify-self: start;
  min-height: 44px;
  padding: 0 20px;
  border: 1px solid var(--gd-ink);
  border-radius: 2px;
  background: var(--gd-ink);
  color: var(--gd-ground);
  font: inherit;
  font-size: 0.9375rem;
  font-weight: 600;
  cursor: pointer;
}

.nw-btn--quiet {
  background: transparent;
  color: var(--gd-ink);
  border-color: var(--gd-rule-strong);
}

.nw-result {
  display: grid;
  gap: 4px;
}

.nw-result__line {
  margin: 0;
  font-family: var(--gd-font-display);
  font-size: clamp(1.75rem, 3vw, 2.5rem);
  line-height: 1.1;
  color: var(--gd-ink);
  animation: nw-aparecer 700ms var(--gd-ease) both;
}

.nw-block {
  padding-top: 20px;
  border-top: 1px solid var(--gd-rule);
}

.nw-h3 {
  margin: 0 0 14px;
  font-size: 0.8125rem;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--gd-ink-3);
}

/* pistas */
.nw-clues {
  display: grid;
  margin: 0;
}

.nw-clue {
  display: grid;
  grid-template-columns: 8.5rem minmax(0, 1fr);
  gap: 12px;
  align-items: baseline;
  padding: 10px 0;
  border-bottom: 1px solid var(--gd-rule);
}

.nw-clue dt {
  font-size: 0.875rem;
  color: var(--gd-ink-3);
}

.nw-clue dd {
  margin: 0;
  color: var(--gd-ink);
  font-weight: 600;
}

.nw-clue.is-open dd {
  animation: nw-aparecer 500ms var(--gd-ease) both;
}

.nw-clue dd.nw-clue__locked {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.875rem;
  font-weight: 400;
  color: var(--gd-ink-3);
}

.nw-clue__locked .pi {
  font-size: 0.75rem;
}

/* intentos */
.nw-guesses {
  display: grid;
  gap: 0;
  margin: 0;
  padding: 0;
  list-style: none;
}

.nw-guess {
  display: grid;
  grid-template-columns: 1.75rem minmax(0, 1fr);
  gap: 10px;
  padding: 12px 0;
  border-bottom: 1px solid var(--gd-rule);
  animation: nw-aparecer 400ms var(--gd-ease) both;
}

.nw-guess__n {
  font-family: var(--gd-font-display);
  font-size: 1.25rem;
  line-height: 1.2;
  color: var(--gd-ink-3);
}

.nw-guess.is-right .nw-guess__n {
  color: var(--gd-brass);
}

.nw-guess__body {
  display: grid;
  gap: 8px;
  min-width: 0;
}

.nw-guess__name {
  font-weight: 600;
  color: var(--gd-ink);
}

.nw-guess__hints {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.nw-chip {
  padding: 3px 9px;
  border: 1px solid var(--gd-rule-strong);
  border-radius: 2px;
  font-size: 0.8125rem;
  color: var(--gd-ink-2);
}

.nw-chip.is-match {
  border-color: var(--gd-brass);
  background: color-mix(in srgb, var(--gd-brass) 12%, transparent);
  color: var(--gd-ink);
}

/* estadisticas */
.nw-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin: 0 0 20px;
}

.nw-stats dt {
  font-size: 0.8125rem;
  color: var(--gd-ink-3);
}

.nw-stats dd {
  margin: 4px 0 0;
  font-family: var(--gd-font-display);
  font-size: 2rem;
  line-height: 1;
  color: var(--gd-ink);
  font-variant-numeric: tabular-nums;
}

.nw-dist {
  display: grid;
  gap: 4px;
  margin: 0 0 20px;
  padding: 0;
  list-style: none;
}

.nw-dist li {
  display: grid;
  grid-template-columns: 1rem minmax(0, 1fr);
  align-items: center;
  gap: 10px;
  font-size: 0.8125rem;
  color: var(--gd-ink-3);
}

.nw-dist__bar {
  display: flex;
  justify-content: flex-end;
  width: max(28px, calc(var(--w) * 100%));
  padding: 2px 8px;
  border-radius: 0 2px 2px 0;
  background: var(--gd-rule-strong);
  color: var(--gd-ink);
  font-variant-numeric: tabular-nums;
}

.nw-dist li.is-today .nw-dist__bar {
  background: var(--gd-brass);
  color: var(--gd-ground);
}

.nw-next {
  margin: 0 0 14px;
  color: var(--gd-ink-3);
}

.nw-next strong {
  color: var(--gd-ink);
}

.nw-text-btn:focus-visible,
.nw-btn:focus-visible {
  outline: 2px solid var(--gd-brass);
  outline-offset: 3px;
}

@keyframes nw-aparecer {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: none; }
}


@keyframes nw-brillo {
  to { transform: translateX(110%); }
}

/* en movil el lienzo va tras el titulo y antes del campo: el panel se
   disuelve y sus piezas se ordenan alrededor del cuadro */
@media (max-width: 900px) {
  .nw-layout {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 20px;
  }

  .nw-panel,
  .nw-col {
    display: contents;
  }

  .nw-stage {
    order: 1;
    margin: 8px 0;
  }

  /* titulo, cuadro, campo, intentos, pistas y registro */
  .nw-panel > :nth-child(n+4) {
    order: 2;
  }

  .nw-block--guesses {
    order: 3;
  }

  .nw-panel > .nw-block--clues {
    order: 4;
  }

  .nw-panel > .nw-block--stats {
    order: 5;
  }

  .nw-title {
    font-size: clamp(2.5rem, 11vw, 3.5rem);
  }
}

/* en el movil el resumen cabe sin scroll: las pistas de cada fallo ya
   estan en la pagina, el modal deja solo los nombres */
@media (max-width: 560px) {
  .nw-trail li:not(.is-right) .nw-trail__hint {
    display: none;
  }

  .nw-trail li {
    align-items: center;
    padding-top: 8px;
    padding-bottom: 8px;
  }

  .nw-trail__mark {
    margin-top: 0;
  }
}

@media (max-width: 480px) {
  .nw-clue {
    grid-template-columns: 6.5rem minmax(0, 1fr);
  }

  .nw-stats dd {
    font-size: 1.5rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .nw-canvas__img {
    transition: none;
  }

  .nw-canvas.is-done .nw-canvas__glint,
  .nw-plaque__name,
  .nw-result__line,
  .nw-clue.is-open dd,
  .nw-guess,
  .nw-second,
  .nw.is-celebrating .nw-canvas__frame,
  .nw-modal__inner::before,
  .nw-modal__kicker,
  .nw-modal__title,
  .nw-modal__work,
  .nw-trail li,
  .nw-trail li.is-right::before,
  .nw-trail li.is-right .nw-trail__mark,
  .nw-modal__foot,
  .nw-dim,
  .nw.is-mourning .nw-canvas__img,
  .nw.is-mourning .nw-canvas__frame,
  .nw-notice,
  .nw-modal__work--reveal img,
  .nw-modal__work--reveal figcaption {
    animation: none;
  }

  .nw-wash {
    animation: none;
    opacity: 0.4;
  }

  /* sin movimiento el modal solo aparece, sin desplazarse */
  .nw-modal[open],
  .nw-modal--loss[open] {
    animation: nw-fondo-entra 200ms ease both;
  }
}
</style>
