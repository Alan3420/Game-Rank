<template>
  <!-- Cuenta creada: un anillo de latón se dibuja, se llena y traza el
       check; dos ondas de luz salen de el y la sala anuncia que la galeria
       esta abierta. Una linea de latón marca la espera hasta el login. -->
  <Teleport to="body">
    <Transition name="rc">
      <div v-if="registroCompletado.activo" class="rc cw-scope" :class="{ 'is-leaving': saliendo }"
        role="dialog" aria-modal="true" aria-labelledby="rc-title" aria-describedby="rc-lead">
        <div class="rc__body">
          <div class="rc__seal" aria-hidden="true">
            <span class="rc__wave"></span>
            <span class="rc__wave rc__wave--2"></span>
            <svg class="rc__svg" viewBox="0 0 120 120" focusable="false">
              <circle class="rc__disc" cx="60" cy="60" r="44" />
              <circle class="rc__ring" cx="60" cy="60" r="44" pathLength="100" />
              <path class="rc__check" d="M40 61.5 L53.5 75 L81 46" pathLength="100" />
            </svg>
          </div>

          <p class="rc__kicker">{{ $t('acceso.creada') }}</p>
          <h2 id="rc-title" class="rc__title">{{ $t('acceso.abierta') }}</h2>
          <p id="rc-lead" class="rc__lead">
            <template v-if="registroCompletado.email">{{ $t('acceso.registradoComo') }} <strong>{{ registroCompletado.email }}</strong>.</template>
            {{ $t('acceso.entraParaColgar') }}
          </p>

          <button ref="boton" type="button" class="rc__btn" @click="continuar">
            {{ $t('acceso.seguir') }}
            <i aria-hidden="true" class="pi pi-arrow-right"></i>
          </button>

          <span class="rc__timer" aria-hidden="true"><span class="rc__timer-fill"></span></span>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, watch, nextTick, onBeforeUnmount } from 'vue';
import { useRouter } from 'vue-router';
import { registroCompletado } from '../../store/registroCompletado.js';

// la espera coincide con la linea de latón (ver .rc__timer-fill)
const ESPERA_MS = 4200;
const SALIDA_MS = 420;

const router = useRouter();
const boton = ref(null);
const saliendo = ref(false);
let temporizador = 0;

function bloquearPagina(bloquear) {
  const app = document.getElementById('app');
  if (app) app.inert = bloquear;
}

async function continuar() {
  if (saliendo.value || !registroCompletado.activo) return;
  clearTimeout(temporizador);
  saliendo.value = true;
  // el login se monta debajo mientras la pantalla aun lo cubre
  try {
    await router.push({ path: '/login', query: registroCompletado.consulta, state: { email: registroCompletado.email } });
  } catch (e) { /* navegacion cancelada: se cierra igual */ }
  setTimeout(() => {
    registroCompletado.activo = false;
    saliendo.value = false;
    bloquearPagina(false);
    // con el email ya escrito, lo siguiente es la contraseña
    const campo = document.getElementById(registroCompletado.email ? 'passwd' : 'email');
    if (campo) campo.focus();
  }, SALIDA_MS);
}

watch(() => registroCompletado.activo, async (activo) => {
  if (!activo) return;
  bloquearPagina(true);
  await nextTick();
  if (boton.value) boton.value.focus({ preventScroll: true });
  temporizador = setTimeout(continuar, ESPERA_MS);
});

onBeforeUnmount(() => {
  clearTimeout(temporizador);
  bloquearPagina(false);
});
</script>

<style scoped>
.rc {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: grid;
  place-items: center;
  padding: 24px;
  background: var(--gd-ground);
  color: var(--gd-ink);
}

.rc__body {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  max-width: 34rem;
  text-align: center;
  /* centro optico, como la pantalla de carga */
  transform: translateY(-3vh);
}

/* ── el sello ── */
.rc__seal {
  position: relative;
  width: clamp(104px, 12vw, 128px);
  aspect-ratio: 1;
  margin-bottom: 32px;
}

.rc__svg {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.rc__ring {
  fill: none;
  stroke: var(--gd-brass);
  stroke-width: 2.5;
  stroke-linecap: round;
  stroke-dasharray: 100;
  stroke-dashoffset: 100;
  transform: rotate(-90deg);
  transform-origin: 60px 60px;
  animation: rc-trazo 800ms 250ms cubic-bezier(0.65, 0, 0.35, 1) forwards;
}

.rc__disc {
  fill: var(--gd-brass);
  transform-origin: 60px 60px;
  transform: scale(0);
  animation: rc-llenar 620ms 950ms cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
}

.rc__check {
  fill: none;
  stroke: var(--gd-ground);
  stroke-width: 7;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 100;
  stroke-dashoffset: 100;
  animation: rc-trazo 480ms 1250ms cubic-bezier(0.65, 0, 0.35, 1) forwards;
}

/* dos ondas de luz cuando el check se cierra */
.rc__wave {
  position: absolute;
  inset: 13%;
  border: 1.5px solid var(--gd-brass);
  border-radius: 50%;
  opacity: 0;
  animation: rc-onda 1300ms 1500ms var(--gd-ease) forwards;
}

.rc__wave--2 {
  animation-delay: 1700ms;
}

/* ── el texto ── */
.rc__kicker {
  margin: 0 0 12px;
  font-size: 0.8125rem;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--gd-brass);
  animation: rc-subir 700ms 1350ms var(--gd-ease) both;
}

.rc__title {
  margin: 0;
  font-family: var(--gd-font-display);
  font-size: clamp(2.25rem, 6vw, 3.5rem);
  font-weight: 400;
  line-height: 1.05;
  letter-spacing: -0.02em;
  color: var(--gd-ink);
  animation: rc-subir 800ms 1450ms var(--gd-ease) both;
}

.rc__lead {
  margin: 16px 0 0;
  font-size: 1.0625rem;
  line-height: 1.55;
  color: var(--gd-ink-2);
  overflow-wrap: anywhere;
  animation: rc-subir 800ms 1580ms var(--gd-ease) both;
}

.rc__lead strong {
  color: var(--gd-ink);
  font-weight: 600;
}

.rc__btn {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-height: 48px;
  margin-top: 32px;
  padding: 0 24px;
  border: 1px solid var(--gd-ink);
  border-radius: 2px;
  background: var(--gd-ink);
  color: var(--gd-ground);
  font: inherit;
  font-size: 0.9375rem;
  font-weight: 600;
  cursor: pointer;
  animation: rc-subir 800ms 1720ms var(--gd-ease) both;
}

.rc__btn .pi {
  font-size: 0.8125rem;
  transition: transform 300ms var(--gd-ease);
}

@media (hover: hover) and (pointer: fine) {
  .rc__btn:hover .pi {
    transform: translateX(4px);
  }
}

.rc__btn:focus-visible {
  outline: 2px solid var(--gd-brass);
  outline-offset: 3px;
}

/* la espera hasta el login: una linea de latón que se llena */
.rc__timer {
  display: block;
  width: 160px;
  height: 2px;
  margin-top: 28px;
  overflow: hidden;
  border-radius: 1px;
  background: var(--gd-rule);
  animation: rc-subir 600ms 1720ms ease both;
}

.rc__timer-fill {
  display: block;
  height: 100%;
  background: var(--gd-brass);
  transform: scaleX(0);
  transform-origin: left;
  /* termina a los 4200 ms, cuando pasa solo al login */
  animation: rc-espera 2480ms 1720ms linear forwards;
}

/* ── salida: el contenido se retira y la sala se desvanece sobre el login ── */
.rc.is-leaving .rc__body {
  transition: transform 420ms var(--gd-ease-in), opacity 360ms ease;
  transform: translateY(calc(-3vh - 16px)) scale(0.98);
  opacity: 0;
}

.rc.is-leaving {
  transition: opacity 420ms ease 80ms;
  opacity: 0;
}

.rc-enter-active {
  transition: opacity 320ms ease;
}

.rc-enter-from {
  opacity: 0;
}

@keyframes rc-trazo {
  to { stroke-dashoffset: 0; }
}

@keyframes rc-llenar {
  from { transform: scale(0); }
  to { transform: scale(1); }
}

@keyframes rc-onda {
  0% { opacity: 0.55; transform: scale(1); }
  100% { opacity: 0; transform: scale(2.1); }
}

@keyframes rc-subir {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: none; }
}

@keyframes rc-espera {
  to { transform: scaleX(1); }
}

@media (prefers-reduced-motion: reduce) {
  .rc__ring,
  .rc__check,
  .rc__disc {
    animation: none;
    stroke-dashoffset: 0;
    transform: none;
  }

  .rc__ring {
    transform: rotate(-90deg);
  }

  .rc__wave {
    display: none;
  }

  .rc__kicker,
  .rc__title,
  .rc__lead,
  .rc__btn,
  .rc__timer {
    animation: none;
  }

  .rc__timer-fill {
    animation-delay: 0ms;
    animation-duration: 4200ms;
  }

  .rc.is-leaving .rc__body {
    transform: translateY(-3vh);
  }
}
</style>
