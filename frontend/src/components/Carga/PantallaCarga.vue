<template>
  <!-- Pantalla de carga al entrar: la luz recorre el rail y va encendiendo
       los tres marcos de la sala mientras la obra baja del rail a su marco.
       Lo que ha bajado la obra es lo que ha llegado de verdad. Si se
       rechaza la entrada, la luz vuelve hacia la puerta en rojo y la sala
       se apaga. -->
  <Teleport to="body">
    <Transition name="carga">
      <div v-if="pantallaCarga.activa" ref="raiz" class="carga cw-scope"
        :class="{ 'is-completa': pantallaCarga.completa, 'is-rechazada': pantallaCarga.rechazada }"
        tabindex="-1" :aria-busy="!pantallaCarga.completa && !pantallaCarga.rechazada">
        <p class="carga__sr" role="status">{{ mensaje }}</p>

        <div class="carga__sala" aria-hidden="true">
          <svg class="carga__mark" viewBox="0 -18.48 234.32 194.48" focusable="false">
            <defs>
              <clipPath id="carga-rail">
                <path :d="RAIL" />
              </clipPath>
            </defs>

            <path class="carga__rail" :d="RAIL" />
            <line class="carga__luz" x1="-4" y1="-15" x2="234.32" y2="65.75" pathLength="100" clip-path="url(#carga-rail)" />

            <path class="carga__marco carga__marco--1" fill-rule="evenodd" :d="MARCOS[0]" />
            <path class="carga__marco carga__marco--2" fill-rule="evenodd" :d="MARCOS[1]" />
            <path class="carga__marco carga__marco--3" fill-rule="evenodd" :d="MARCOS[2]" />

            <path class="carga__lienzo" :d="OBRA" />
            <path v-if="obraColgada" class="carga__obra" :d="obraColgada" />
          </svg>

          <p class="carga__nombre">Game Rank</p>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch, onBeforeUnmount, nextTick } from 'vue';
import { pantallaCarga } from '../../store/pantallaCarga.js';

// la misma geometria que BrandMark, separada por piezas para animarlas
const RAIL = 'M0 -18.48 L234.32 65.75 L0 -8.8Z';
const MARCOS = [
  'M0 0 L92 26.99 L92 149.01 L0 176Z M12 160.96 L83.68 142.8 L83.68 33.2 L12 15.04Z',
  'M112 32.85 L167.2 49.05 L167.2 126.95 L112 143.15Z M119.52 133.72 L161.89 122.99 L161.89 53.01 L119.52 42.28Z',
  'M179.2 52.57 L212.32 62.28 L212.32 113.72 L179.2 123.43Z M184.03 117.38 L208.81 111.1 L208.81 64.9 L184.03 58.62Z'
];
const OBRA = 'M29.2 39.81 L66.48 46.45 L66.48 129.55 L29.2 136.19Z';
// la obra es un trapecio en perspectiva: el lado cercano mide mas que el
// lejano, asi que el borde que baja se inclina igual que el marco y al
// llegar al final coincide con la obra sin salirse
const ALTO_IZQ = 96.38;
const ALTO_DER = 83.1;

const raiz = ref(null);

const mensaje = computed(function () {
  if (pantallaCarga.rechazada) return 'Incorrect email or password.';
  if (pantallaCarga.completa) return 'Your gallery is ready.';
  return 'Opening your gallery.';
});
const obraColgada = ref('');

var mostrado = 0;
var anterior = 0;
var fotograma = 0;

var rechazoDesde = 0;
var alRechazar = 0;

function pintar(ahora) {
  var dt = anterior ? ahora - anterior : 16;
  anterior = ahora;

  if (pantallaCarga.rechazada) {
    // la obra se pone en rojo, espera un instante y se recoge hacia el rail
    if (!rechazoDesde) {
      rechazoDesde = ahora;
      alRechazar = mostrado;
    }
    var avance = Math.min(Math.max((ahora - rechazoDesde - 220) / 560, 0), 1);
    mostrado = alRechazar * (1 - avance * avance * (3 - 2 * avance));
  } else {
    var objetivo = pantallaCarga.objetivo(ahora);
    // se acerca al objetivo con suavidad, nunca lo adelanta ni retrocede
    if (objetivo > mostrado) mostrado += (objetivo - mostrado) * (1 - Math.exp(-dt / 140));
  }
  obraColgada.value = trazarObra(mostrado);
  fotograma = requestAnimationFrame(pintar);
}

function trazarObra(fraccion) {
  if (fraccion < 0.002) return '';
  var izquierda = (39.81 + fraccion * ALTO_IZQ).toFixed(2);
  var derecha = (46.45 + fraccion * ALTO_DER).toFixed(2);
  return 'M29.2 39.81 L66.48 46.45 L66.48 ' + derecha + ' L29.2 ' + izquierda + 'Z';
}

function parar() {
  cancelAnimationFrame(fotograma);
  fotograma = 0;
}

function bloquearPagina(bloquear) {
  var app = document.getElementById('app');
  if (app) app.inert = bloquear;
}

watch(() => pantallaCarga.activa, async function (activa) {
  if (activa) {
    mostrado = 0;
    anterior = 0;
    rechazoDesde = 0;
    obraColgada.value = '';
    bloquearPagina(true);
    fotograma = requestAnimationFrame(pintar);
    await nextTick();
    if (raiz.value) raiz.value.focus({ preventScroll: true });
    return;
  }
  parar();
  bloquearPagina(false);
  // el foco pasa al contenido de la vista a la que se ha entrado, o al campo
  // que pida quien cierra (la contraseña tras un rechazo)
  var destino = document.getElementById(pantallaCarga.focoAlSalir || 'contenido');
  if (destino) destino.focus({ preventScroll: true });
});

onBeforeUnmount(function () {
  parar();
  bloquearPagina(false);
});
</script>

<style scoped>
.carga {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: grid;
  place-items: center;
  background: var(--gd-ground);
  color: var(--gd-ink);
  outline: none;
}

.carga__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

.carga__sala {
  display: flex;
  flex-direction: column;
  align-items: center;
  /* centro optico: un poco por encima del centro geometrico */
  transform: translateY(-3vh);
}

.carga__mark {
  width: clamp(132px, 15vw, 176px);
  height: auto;
  overflow: visible;
}

/* ── la luz recorre el rail ── */
.carga__rail {
  fill: currentColor;
  opacity: 0.32;
}

.carga__luz {
  stroke: var(--gd-brass);
  stroke-width: 14;
  stroke-linecap: butt;
  stroke-dasharray: 16 120;
  stroke-dashoffset: 16;
  animation: carga-luz 1.5s linear infinite;
}

@keyframes carga-luz {
  0% { stroke-dashoffset: 8; }
  100% { stroke-dashoffset: -92; }
}

/* ── los marcos se encienden de uno en uno, del cercano al lejano ── */
.carga__marco {
  fill: currentColor;
  opacity: 0.24;
  animation: 1.5s ease-in-out infinite;
}

.carga__marco--1 { animation-name: carga-marco-1; }
.carga__marco--2 { animation-name: carga-marco-2; }
.carga__marco--3 { animation-name: carga-marco-3; }

@keyframes carga-marco-1 {
  0% { opacity: 0.24; }
  9%, 26% { opacity: 1; }
  40%, 100% { opacity: 0.24; }
}

@keyframes carga-marco-2 {
  0%, 30% { opacity: 0.24; }
  40%, 57% { opacity: 1; }
  71%, 100% { opacity: 0.24; }
}

@keyframes carga-marco-3 {
  0%, 61% { opacity: 0.24; }
  71%, 88% { opacity: 1; }
  100% { opacity: 0.24; }
}

/* ── la obra baja del rail a su marco ── */
.carga__lienzo {
  fill: var(--gd-brass);
  opacity: 0.12;
}

.carga__obra {
  fill: var(--gd-brass);
}

.carga__nombre {
  margin: 28px 0 0;
  font-family: var(--gd-font-display);
  font-size: clamp(1.375rem, 2vw, 1.625rem);
  line-height: 1;
  letter-spacing: -0.01em;
  color: var(--gd-ink);
  animation: carga-nombre 0.9s 0.2s ease-out both;
}

@keyframes carga-nombre {
  from { opacity: 0; }
  to { opacity: 1; }
}

/* ── la obra ya colgada: la sala entera encendida ── */
.carga.is-completa .carga__marco,
.carga.is-completa .carga__luz {
  animation: none;
  transition: opacity 0.3s ease-out;
}

.carga.is-completa .carga__marco {
  opacity: 1;
}

.carga.is-completa .carga__luz {
  opacity: 0;
}

/* ── rechazo: la luz vuelve hacia la puerta en rojo, los marcos se
   encienden del lejano al cercano y la sala se apaga ── */
.carga.is-rechazada .carga__luz {
  stroke: var(--gd-danger);
  animation: carga-luz-atras 0.6s linear both;
}

@keyframes carga-luz-atras {
  from { stroke-dashoffset: -92; }
  to { stroke-dashoffset: 8; }
}

.carga.is-rechazada .carga__marco {
  animation: 1.25s ease-in-out both;
}

.carga.is-rechazada .carga__marco--3 { animation-name: carga-rechazo-3; }
.carga.is-rechazada .carga__marco--2 { animation-name: carga-rechazo-2; }
.carga.is-rechazada .carga__marco--1 { animation-name: carga-rechazo-1; }

@keyframes carga-rechazo-3 {
  0% { opacity: 0.24; }
  8%, 20% { opacity: 1; fill: var(--gd-danger); }
  34%, 100% { opacity: 0.12; fill: var(--gd-danger); }
}

@keyframes carga-rechazo-2 {
  0%, 14% { opacity: 0.24; }
  24%, 36% { opacity: 1; fill: var(--gd-danger); }
  50%, 100% { opacity: 0.12; fill: var(--gd-danger); }
}

@keyframes carga-rechazo-1 {
  0%, 30% { opacity: 0.24; }
  40%, 56% { opacity: 1; fill: var(--gd-danger); }
  76%, 100% { opacity: 0.12; fill: var(--gd-danger); }
}

/* el lienzo vacio: no hay obra que colgar */
.carga.is-rechazada .carga__lienzo {
  animation: carga-lienzo-rechazo 1.25s ease-out both;
}

@keyframes carga-lienzo-rechazo {
  0%, 40% { fill: var(--gd-brass); opacity: 0.12; }
  56% { fill: var(--gd-danger); opacity: 0.6; }
  100% { fill: var(--gd-danger); opacity: 0.22; }
}

.carga.is-rechazada .carga__obra {
  fill: var(--gd-danger);
  transition: fill 0.18s ease-out;
}

.carga.is-rechazada .carga__nombre {
  color: var(--gd-ink-3);
  transition: color 0.6s ease-out 0.5s;
}

/* ── entrada y salida ── */
.carga-enter-active {
  transition: opacity 0.24s ease-out;
}

.carga-leave-active {
  transition: opacity 0.52s ease-out;
}

.carga-enter-from,
.carga-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .carga__luz {
    display: none;
  }

  .carga__marco {
    animation: none;
    opacity: 1;
  }

  .carga__nombre {
    animation: none;
  }

  /* rechazo sin recorrido: la sala pasa a rojo y se apaga en su sitio */
  .carga.is-rechazada .carga__marco,
  .carga.is-rechazada .carga__lienzo {
    animation: none;
    fill: var(--gd-danger);
    transition: fill 0.2s, opacity 0.6s 0.4s;
  }

  .carga.is-rechazada .carga__marco {
    opacity: 0.4;
  }

  .carga.is-rechazada .carga__lienzo {
    opacity: 0.4;
  }

  .carga-leave-active {
    transition-duration: 0.2s;
  }
}
</style>
