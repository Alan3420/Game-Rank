<template>
  <div class="nf card-world">
    <div class="nf-shell">

      <!-- el marco vacio: la marca palida en la pared donde colgaba algo -->
      <div class="nf-wall" aria-hidden="true">
        <div class="nf-frame">
          <span class="nf-lamp"></span>
          <div class="nf-frame__ghost"></div>
        </div>
        <p class="nf-plate">
          <span class="nf-plate__name">Untitled (404)</span>
          <span>Removed from the wall</span>
        </p>
      </div>

      <div class="nf-text">
        <h1 class="nf-title">Nothing hangs here.</h1>
        <p class="nf-lead">
          This address doesn't match any page in Game Rank. The link may have a typo,
          or the page was moved.
        </p>
        <p class="nf-path"><span class="sr-only">Requested address: </span><code>{{ $route.fullPath }}</code></p>
        <div class="nf-actions">
          <router-link to="/" class="nf-btn nf-btn--solid">Go home</router-link>
          <router-link v-if="conSesion" to="/content/overview" class="nf-btn nf-btn--line">Browse the catalog</router-link>
          <router-link v-else to="/login" class="nf-btn nf-btn--line">Sign in</router-link>
          <button type="button" class="nf-back" @click="volver">
            <i aria-hidden="true" class="pi pi-arrow-left"></i>
            Go back
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import jsNotFound from './script_NotFound.js';

export default {
  name: 'NotFound',
  mixins: [jsNotFound]
};
</script>

<style scoped src="./style_NotFound.css"></style>
