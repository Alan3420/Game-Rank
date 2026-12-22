<template>
  <!-- La obra de la recepcion: un juego colgado a sangre con su cartela -->
  <figure class="ao" :aria-label="obra ? $t('acceso.obraDe', { nombre: obra.name }) : null">
    <div class="ao__art">
      <GameImage v-if="obra" :src="obra.imge_url" variant="wide" alt="" eager width="1280" height="720" />
    </div>
    <div class="ao__shade" aria-hidden="true"></div>
    <figcaption class="ao__label">
      <slot :obra="obra">
        <template v-if="obra">
          <span class="ao__name">{{ obra.name }}</span>
          <span>{{ datos }}</span>
        </template>
      </slot>
    </figcaption>
  </figure>
</template>

<script>
import GameImage from '../Image/GameImage.vue';
import { obtenerUnaObra } from '../../services/trailers.js';

export default {
  name: 'ObraAcceso',
  components: { GameImage },

  data() {
    return { obra: null };
  },

  computed: {
    datos() {
      if (!this.obra) return '';
      var partes = [];
      if (this.obra.release_date) partes.push(String(this.obra.release_date).slice(0, 4));
      if (this.obra.metacritic) partes.push('Metacritic ' + this.obra.metacritic);
      return partes.join(' · ');
    }
  },

  async mounted() {
    this.obra = await obtenerUnaObra();
  }
};
</script>

<style scoped>
.ao {
    position: relative;
    height: 100%;
    margin: 0;
    overflow: hidden;
    background: var(--gd-skel);
}

.ao__art {
    position: absolute;
    inset: 0;
}

.ao__art :deep(img) {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    animation: ao-in 900ms var(--gd-ease) both;
}

@keyframes ao-in {
    from { opacity: 0; transform: scale(1.03); }
    to { opacity: 1; transform: none; }
}

/* mismo calculo que el hero: legible aunque la obra sea blanca */
.ao__shade {
    position: absolute;
    inset: 0;
    background: linear-gradient(to top, rgba(10, 8, 6, 0.86) 0%, rgba(10, 8, 6, 0.5) 22%, rgba(10, 8, 6, 0) 44%);
    pointer-events: none;
}

.ao__label {
    position: absolute;
    left: clamp(20px, 3vw, 48px);
    right: clamp(20px, 3vw, 48px);
    bottom: clamp(20px, 3.5vw, 44px);
    display: grid;
    gap: 2px;
    font-size: 0.8125rem;
    color: rgba(237, 231, 221, 0.84);
}

.ao__label :deep(.ao__name) {
    font-family: var(--gd-font-display);
    font-size: 1.25rem;
    line-height: 1.2;
    color: #EDE7DD;
}

@media (prefers-reduced-motion: reduce) {
    .ao__art :deep(img) {
        animation: none;
    }
}
</style>
