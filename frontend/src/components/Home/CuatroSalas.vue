<template>
  <section ref="raiz" class="cs" aria-labelledby="cs-title">
    <div class="cs-head">
      <h2 id="cs-title" class="cs-h2">Every game gets a room.</h2>
      <p class="cs-lead">
        Your gallery has four rooms, and a game moves between them as you play.
        Pick where {{ juego.name }} would hang.
      </p>
    </div>

    <div class="cs-wall" role="group" aria-label="Pick a room" :style="{ '--vuelo': vuelo + 'ms' }">
      <button v-for="(clave, i) in SALAS" :key="clave" type="button" class="cs-room cw-frame"
        :class="['cw-frame--' + clave, { 'is-lit': sala === clave }]" :style="lugar(i)"
        :aria-pressed="sala === clave" @click="elegir(clave)">
        <span class="cs-bay" aria-hidden="true">
          <span class="cs-light"></span>
          <span class="cs-slot"></span>
        </span>
        <span class="cs-no" aria-hidden="true">{{ NUMERALES[i] }}</span>
        <span class="cs-name">{{ STATUS_META[clave].label }}</span>
        <span class="cs-desc">{{ STATUS_META[clave].desc }}</span>
      </button>

      <!-- una sola obra: la rejilla la pone en su sala y el vuelo la lleva -->
      <span ref="obra" class="cs-work" :style="lugar(SALAS.indexOf(sala))" aria-hidden="true">
        <span ref="colgada" v-cuelga="ID_DEMO" class="cs-work__hang">
          <GameImage :src="juego.imge_url" variant="crop" alt="" width="600" height="400" />
        </span>
      </span>
    </div>
  </section>
</template>

<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import GameImage from '../Image/GameImage.vue';
import { STATUS_META } from '../../utils/statusMeta.js';
import { alCambiarEstado } from '../../utils/colgar.js';
import { prepararEntradas } from '../../utils/entradas.js';

// Portada del invitado: las cuatro salas en una pared y un juego que cambia
// de sala delante de quien mira. Al llegar se cuelga en "Pending" y pasa
// solo a "Playing"; desde ahi lo mueve el visitante

defineProps({ juego: { type: Object, required: true } });

const SALAS = ['jugando', 'pendiente', 'pausado', 'completado'];
const NUMERALES = ['I', 'II', 'III', 'IV'];
const ID_DEMO = 'demo-salas';
const CURVA = 'cubic-bezier(0.5, 0.05, 0.1, 1)';

const raiz = ref(null);
const obra = ref(null);
const colgada = ref(null);
const sala = ref('jugando');
const vuelo = ref(0);
let entradas = null;
let demostracion = 0;
let marco = 0;
// en cuanto el visitante elige, la demostracion ya no mueve nada
let elegida = false;

function quieto() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// en fila en escritorio y de dos en dos en el movil
function lugar(i) {
  return { '--i': i, '--fila': Math.floor(i / 2) + 1, '--par': i % 2 + 1, '--col': i + 1 };
}

function elegir(clave) {
  elegida = true;
  clearTimeout(demostracion);
  mover(clave);
}

async function mover(clave) {
  if (clave === sala.value) return;
  const el = obra.value;
  const antes = { x: el.offsetLeft, y: el.offsetTop };
  sala.value = clave;
  clearTimeout(marco);
  if (quieto()) return;
  await nextTick();
  const dx = antes.x - el.offsetLeft;
  const dy = antes.y - el.offsetTop;
  const dura = Math.round(Math.min(860, 520 + Math.hypot(dx, dy) * 0.32));
  vuelo.value = dura;

  // cada vuelo se suma al que siga en marcha: cambiar de idea a mitad no
  // da saltos ni frena la obra en seco
  el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0px, 0px)' }],
    { duration: dura, easing: CURVA, composite: 'add' });

  // cuelga de su clavo: por el camino se queda atras y al frenar se pasa
  const g = Math.abs(dx) < 20 ? 0 : 3.4 * -Math.sign(dx);
  const total = dura + 820;
  const paso = (ms, y, escala, giro) => ({
    offset: ms / total, easing: 'ease-in-out',
    transform: `translateY(${y}px) scale(${escala}) rotate(${giro}deg)`,
  });
  colgada.value.animate([
    paso(0, 0, 1, 0),
    paso(dura * 0.4, -10, 1.06, g),
    paso(dura * 0.94, 0, 1, -g * 0.55),
    paso(dura + 260, 0, 1, g * 0.28),
    paso(dura + 540, 0, 1, -g * 0.1),
    paso(total, 0, 1, 0),
  ], { duration: total, composite: 'add' });

  // el marco del color de la sala se dibuja al llegar
  marco = setTimeout(() => alCambiarEstado(ID_DEMO, clave), dura * 0.86);
}

onMounted(() => {
  entradas = prepararEntradas(raiz.value, '.cs-head, .cs-wall', (el) => {
    if (el.classList.contains('cs-wall') && !elegida) demostracion = setTimeout(() => { if (!elegida) mover('jugando'); }, 2300);
  }, '-28%');
  if (entradas) sala.value = 'pendiente';
});

onBeforeUnmount(() => {
  clearTimeout(demostracion);
  clearTimeout(marco);
  if (entradas) entradas.disconnect();
});
</script>

<style scoped>
.cs-head {
  display: grid;
  gap: 18px;
  max-width: 760px;
  margin-bottom: clamp(36px, 4.5vw, 60px);
}

.cs-h2 {
  margin: 0;
  font-family: var(--gd-font-display);
  font-size: clamp(2.25rem, 4.4vw, 3.5rem);
  font-weight: 400;
  line-height: 1.06;
  letter-spacing: -0.01em;
  text-wrap: balance;
}

.cs-lead {
  max-width: 56ch;
  margin: 0;
  font-size: 1.125rem;
  color: var(--gd-ink-2);
}

.cs-wall {
  position: relative;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: clamp(12px, 1.6vw, 24px);
}

.cs-room,
.cs-work {
  grid-row: 1;
  grid-column: var(--col);
}

.cs-room {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-content: start;
  column-gap: 14px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--gd-ink);
  text-align: left;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

/* ── el paño de pared de cada sala ── */
.cs-bay {
  position: relative;
  grid-column: 1 / -1;
  display: block;
  aspect-ratio: 5 / 6;
  margin-bottom: 18px;
  overflow: hidden;
  border-bottom: 2px solid var(--gd-rule);
  background: var(--gd-face);
  transition: border-color 420ms ease;
}

.is-lit .cs-bay {
  border-bottom-color: var(--gd-frame);
  transition-delay: calc(var(--vuelo) * 0.75);
}

/* el foco es la sombra de una barra que queda por encima del paño: un
   degradado radial frenaba el primer fotograma en el que aparecia */
.cs-light {
  position: absolute;
  inset: auto 24% 100%;
  height: 40px;
  opacity: 0;
  box-shadow: 0 24px 90px 44px rgba(255, 206, 132, 0.62);
  transition: opacity 320ms ease-out;
}

[data-theme="dark"] .cs-light {
  box-shadow: 0 24px 90px 44px rgba(255, 222, 168, 0.3);
}

/* la luz de la sala que se deja se apaga ya; la nueva espera a la obra */
.is-lit .cs-light {
  opacity: 1;
  transition: opacity 760ms ease-out calc(var(--vuelo) * 0.62);
}

/* el hueco que espera una obra */
.cs-slot {
  position: absolute;
  top: 27%;
  left: 13%;
  width: 74%;
  aspect-ratio: 3 / 2;
  border: 1px dashed var(--gd-rule-strong);
  opacity: 0.55;
  transition: opacity 260ms ease;
}

.is-lit .cs-slot {
  opacity: 0;
  transition-delay: calc(var(--vuelo) * 0.5);
}

.cs-no {
  grid-row: 2 / 4;
  min-width: 1.4em;
  font-family: var(--gd-font-display);
  font-size: 2rem;
  line-height: 1;
  color: var(--gd-frame);
}

[data-theme="dark"] .cs-no {
  color: color-mix(in srgb, var(--gd-frame) 55%, var(--gd-ink));
}

.cs-name {
  font-family: var(--gd-font-display);
  font-size: 1.5rem;
  line-height: 1.1;
}

.cs-desc {
  margin-top: 4px;
  font-size: 0.9375rem;
  color: var(--gd-ink-3);
}

/* ── la obra: misma celda que su sala, encima del hueco. El margen en %
   va con el ancho, igual que el alto del paño ── */
.cs-work {
  z-index: 1;
  align-self: start;
  justify-self: center;
  width: 74%;
  margin-top: 32.4%;
  pointer-events: none;
}

/* con width en % el margen se mide sobre la celda entera */
.cs-work__hang {
  position: relative;
  display: block;
  aspect-ratio: 3 / 2;
  transform-origin: 50% -12px;
  box-shadow: 0 20px 30px -18px rgba(0, 0, 0, 0.75), 0 2px 5px rgba(0, 0, 0, 0.16);
}

.cs-work__hang :deep(img) {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* ── llegada ── */
.cs-head[data-entra="espera"],
.cs-wall[data-entra="espera"] > * { opacity: 0; }

.cs-wall[data-entra="espera"] .cs-light { opacity: 0; }

.cs-head[data-entra="si"] { animation: cs-llegar 760ms var(--gd-ease) backwards; }
.cs-wall[data-entra="si"] > .cs-room { animation: cs-llegar 700ms var(--gd-ease) calc(var(--i) * 80ms) backwards; }
.cs-wall[data-entra="si"] > .cs-work { animation: cs-aparecer 260ms ease-out 480ms backwards; }
.cs-wall[data-entra="si"] .cs-work__hang { animation: cs-colgar 1100ms linear 480ms backwards; }
.cs-wall[data-entra="si"] .is-lit .cs-light { animation: cs-aparecer 900ms ease-out 760ms backwards; }

@keyframes cs-llegar { from { opacity: 0; transform: translateY(18px); } }
@keyframes cs-aparecer { from { opacity: 0; } }

@keyframes cs-colgar {
  0% { transform: translateY(-26px) rotate(-2.2deg); animation-timing-function: cubic-bezier(0.3, 0.6, 0.4, 1); }
  34% { transform: rotate(1.5deg); animation-timing-function: ease-in-out; }
  60% { transform: rotate(-0.8deg); animation-timing-function: ease-in-out; }
  82% { transform: rotate(0.3deg); animation-timing-function: ease-in-out; }
}

@media (hover: hover) and (pointer: fine) {
  .cs-room:not(.is-lit):hover .cs-slot { opacity: 1; }
}

@media (max-width: 760px) {
  .cs-wall {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 28px 14px;
  }

  .cs-room,
  .cs-work {
    grid-row: var(--fila);
    grid-column: var(--par);
  }

  .cs-bay { margin-bottom: 14px; }
  .cs-room { column-gap: 10px; }
  .cs-no { font-size: 1.5rem; }
  .cs-name { font-size: 1.25rem; }
  .cs-desc { font-size: 0.875rem; }
}

@media (prefers-reduced-motion: reduce) {
  .cs-bay,
  .cs-light,
  .cs-slot,
  .is-lit .cs-light {
    transition: none;
  }
}
</style>
