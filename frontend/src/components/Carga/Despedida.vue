<template>
  <!-- Al cerrar sesion: la sala encendida se apaga al reves de como se
       encendio en la pantalla de carga -->
  <Teleport to="body">
    <Transition name="despedida">
      <div v-if="despedida.activa" ref="raiz" class="dp cw-scope" tabindex="-1">
        <p class="dp__sr" role="status">{{ $t('varios.carga.despedida') }}</p>
        <div class="dp__sala" aria-hidden="true">
          <svg class="dp__mark" viewBox="0 -18.48 234.32 194.48" focusable="false">
            <defs>
              <clipPath id="dp-rail"><path :d="RAIL" /></clipPath>
            </defs>
            <path class="dp__rail" :d="RAIL" />
            <line class="dp__luz" x1="-4" y1="-15" x2="234.32" y2="65.75" pathLength="100" clip-path="url(#dp-rail)" />
            <path v-for="(d, i) in MARCOS" :key="i" class="dp__marco" :class="'dp__marco--' + (i + 1)" fill-rule="evenodd" :d="d" />
            <path class="dp__lienzo" :d="OBRA" />
            <path v-if="obra" class="dp__obra" :d="obra" />
          </svg>
          <p class="dp__nombre">Game Rank</p>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { despedida } from '../../store/despedida.js';
import { RAIL, MARCOS, OBRA, trazarObra } from './geometria.js';

const raiz = ref(null);
const obra = ref(trazarObra(1));
const SUBE = 520;
const TRAS = 160;
let fotograma = 0;

// la obra sube despacio al principio y se recoge deprisa en el rail
function subir(inicio) {
  fotograma = requestAnimationFrame(function paso(ahora) {
    const t = Math.min(1, Math.max(0, (ahora - inicio - TRAS) / SUBE));
    obra.value = trazarObra(1 - t * t * (3 - 2 * t));
    if (t < 1) fotograma = requestAnimationFrame(paso);
  });
}

function bloquear(si) {
  const app = document.getElementById('app');
  if (app) app.inert = si;
}

watch(() => despedida.activa, async (activa) => {
  cancelAnimationFrame(fotograma);
  if (activa) {
    obra.value = trazarObra(1);
    bloquear(true);
    subir(performance.now());
    await nextTick();
    if (raiz.value) raiz.value.focus({ preventScroll: true });
    return;
  }
  bloquear(false);
  const destino = document.getElementById('contenido');
  if (destino) destino.focus({ preventScroll: true });
});

onBeforeUnmount(() => {
  cancelAnimationFrame(fotograma);
  bloquear(false);
});
</script>

<style scoped>
.dp {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: grid;
  place-items: center;
  background: var(--gd-ground);
  color: var(--gd-ink);
  outline: none;
}

.dp__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

.dp__sala {
  display: flex;
  flex-direction: column;
  align-items: center;
  transform: translateY(-3vh);
}

.dp__mark {
  width: clamp(132px, 15vw, 176px);
  height: auto;
  overflow: visible;
}

.dp__rail { fill: currentColor; opacity: 0.32; }

/* la luz sale por la puerta: recorre el rail hacia la izquierda y se va */
.dp__luz {
  stroke: var(--gd-brass);
  stroke-width: 14;
  stroke-dasharray: 16 120;
  stroke-dashoffset: 8;
  animation: dp-luz 820ms cubic-bezier(0.55, 0, 0.75, 0.6) 430ms both;
}

@keyframes dp-luz {
  from { stroke-dashoffset: -92; opacity: 0; }
  12% { opacity: 1; }
  to { stroke-dashoffset: 16; opacity: 1; }
}

/* encendida al llegar; se apagan del lejano al cercano */
.dp__marco {
  fill: currentColor;
  animation: dp-apagar 420ms ease-in both;
}

.dp__marco--3 { animation-delay: 420ms; }
.dp__marco--2 { animation-delay: 580ms; }
.dp__marco--1 { animation-delay: 740ms; }

@keyframes dp-apagar {
  from { opacity: 1; }
  to { opacity: 0.16; }
}

.dp__lienzo {
  fill: var(--gd-brass);
  opacity: 0.12;
}

.dp__obra { fill: var(--gd-brass); }

.dp__nombre {
  margin: 28px 0 0;
  font-family: var(--gd-font-display);
  font-size: clamp(1.375rem, 2vw, 1.625rem);
  line-height: 1;
  letter-spacing: -0.01em;
  color: var(--gd-ink);
  animation: dp-nombre 600ms ease-in 700ms both;
}

@keyframes dp-nombre {
  to { color: var(--gd-ink-3); }
}

.despedida-enter-active { transition: opacity 200ms ease-out; }
.despedida-leave-active { transition: opacity 460ms ease-out; }
.despedida-enter-from,
.despedida-leave-to { opacity: 0; }
</style>
