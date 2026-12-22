<template>
  <section v-if="reto" class="br" aria-labelledby="br-title">
    <router-link to="/guess" class="br-link">
      <span class="br-keyhole" aria-hidden="true">
        <img :src="imagenRawg(reto.screenshots[0], 'thumb')" alt="" decoding="async" loading="lazy"
          :style="{ transformOrigin: (reto.focus.x * 100) + '% ' + (reto.focus.y * 100) + '%' }" />
      </span>
      <span class="br-text">
        <span class="br-kicker">{{ t('inicio.reto.numero', { n: reto.number }) }}</span>
        <span id="br-title" class="br-title">{{ t('inicio.reto.titulo') }}</span>
        <span class="br-line">{{ linea }}</span>
      </span>
      <span class="br-cta">
        <span class="br-cta__text">{{ accion }}</span>
        <i aria-hidden="true" class="pi pi-arrow-right"></i>
      </span>
    </router-link>
  </section>
</template>

<script setup>
import { t } from '../../i18n/index.js';
import { computed, ref, onMounted } from 'vue';
import { imagenRawg } from '../../utils/rawgImagen.js';
import { obtenerReto } from '../../services/talDia.js';
import { fechaISO } from './peticionesHome.js';
import { partidaDesdeServidor, estadisticasDesdeServidor } from '../Adivina/partida.js';

// aviso del reto diario: un detalle minimo de la captura y como va la partida

const fecha = fechaISO(new Date());
const reto = ref(null);

// la partida y la racha llegan con el reto, desde el servidor
const partida = computed(() => (reto.value ? partidaDesdeServidor(reto.value.play) : null));
const stats = computed(() => (reto.value ? estadisticasDesdeServidor(reto.value.stats) : null));

const linea = computed(() => {
  const p = partida.value;
  if (!p || (!p.intentos.length && p.estado === 'jugando')) return t('inicio.reto.lema');
  if (p.estado === 'jugando') return t('inicio.reto.espera', { intento: p.intentos.length + 1, total: reto.value.attempts });
  if (p.estado === 'ganada') {
    const racha = stats.value && stats.value.racha > 1 ? t('inicio.reto.racha', { n: stats.value.racha }) : '';
    return t('inicio.reto.acertado', { n: p.intentos.length, racha });
  }
  return t('inicio.reto.escapado');
});

const accion = computed(() => {
  const p = partida.value;
  if (!p || (!p.intentos.length && p.estado === 'jugando')) return t('inicio.reto.jugar');
  if (p.estado === 'jugando') return t('inicio.reto.seguir');
  return t('inicio.reto.resultado');
});

onMounted(async () => {
  try {
    reto.value = await obtenerReto(fecha);
  } catch (e) {
    // sin reto no se muestra nada: la Home sigue igual
    reto.value = null;
  }
});
</script>

<style scoped>
.br-link {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: clamp(16px, 3vw, 32px);
  padding: 20px 0;
  border-top: 1px solid var(--gd-rule);
  border-bottom: 1px solid var(--gd-rule);
  color: inherit;
  text-decoration: none;
}

.br-keyhole {
  position: relative;
  overflow: hidden;
  width: 88px;
  height: 88px;
  border: 5px solid var(--gd-face);
  outline: 1px solid var(--gd-brass);
  background: var(--gd-face);
}

.br-keyhole img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transform: scale(4);
  filter: blur(1.5px);
  transition: transform 900ms var(--gd-ease);
}

@media (hover: hover) and (pointer: fine) {
  .br-link:hover .br-keyhole img {
    transform: scale(3.4);
  }
}

.br-text {
  display: grid;
  gap: 4px;
  min-width: 0;
}

.br-kicker {
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--gd-brass);
}

.br-title {
  font-family: var(--gd-font-display);
  font-size: clamp(1.5rem, 2.6vw, 2rem);
  line-height: 1.1;
  color: var(--gd-ink);
}

.br-line {
  font-size: 0.9375rem;
  color: var(--gd-ink-2);
}

.br-cta {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  font-weight: 600;
  color: var(--gd-ink);
}

.br-cta__text {
  text-decoration: underline;
  text-decoration-color: var(--gd-brass);
  text-underline-offset: 5px;
}

.br-cta .pi {
  font-size: 0.8125rem;
  transition: transform 300ms var(--gd-ease);
}

@media (hover: hover) and (pointer: fine) {
  .br-link:hover .br-cta .pi {
    transform: translateX(4px);
  }
}

.br-link:focus-visible {
  outline: 2px solid var(--gd-brass);
  outline-offset: 4px;
}

@media (max-width: 560px) {
  .br-link {
    grid-template-columns: auto minmax(0, 1fr);
  }

  .br-keyhole {
    width: 72px;
    height: 72px;
  }

  .br-cta {
    grid-column: 2;
    min-height: 32px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .br-keyhole img,
  .br-cta .pi {
    transition: none;
  }
}
</style>
