<template>
  <div class="nf card-world">
    <div class="nf-shell">

      <div class="nf-wall" aria-hidden="true">
        <MarcoVacio class="nf-frame" />
        <p class="nf-plate">
          <span class="nf-plate__name">{{ $t('varios.noEncontrada.obra') }}</span>
          <span>{{ $t('varios.noEncontrada.retirada') }}</span>
        </p>
      </div>

      <div class="nf-text">
        <h1 class="nf-title">{{ $t('varios.noEncontrada.titulo') }}</h1>
        <p class="nf-lead">
          {{ $t('varios.noEncontrada.texto') }}
        </p>
        <p class="nf-path"><span class="sr-only">{{ $t('varios.noEncontrada.direccion') }}</span><code>{{ $route.fullPath }}</code></p>
        <div class="nf-actions">
          <router-link to="/" class="nf-btn nf-btn--solid">{{ $t('varios.noEncontrada.inicio') }}</router-link>
          <router-link v-if="conSesion" to="/content/overview" class="nf-btn nf-btn--line">{{ $t('varios.noEncontrada.catalogo') }}</router-link>
          <router-link v-else to="/login" class="nf-btn nf-btn--line">{{ $t('varios.noEncontrada.entrar') }}</router-link>
          <button type="button" class="nf-back" @click="volver">
            <i aria-hidden="true" class="pi pi-arrow-left"></i>
            {{ $t('varios.noEncontrada.volver') }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import jsNotFound from './script_NotFound.js';
import MarcoVacio from '../CardWorld/MarcoVacio.vue';

export default {
  name: 'NotFound',
  components: { MarcoVacio },
  mixins: [jsNotFound]
};
</script>

<style scoped src="./style_NotFound.css"></style>
