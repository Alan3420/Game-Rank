<template>
  <!-- boton: en la cabecera, junto al tema; menu: en el menu de la cuenta en
       movil. Los dos cambian al otro idioma de un toque. ajustes: los dos a
       la vista para elegir -->
  <button v-if="forma !== 'ajustes'" type="button" class="si" :class="'si--' + forma"
    :aria-label="etiqueta" :title="t('idioma.cambiarA', { nombre: nombre(otro) })" @click="cambiarIdioma(otro)">
    <span v-if="forma === 'boton'" class="si__codigo" aria-hidden="true">{{ idioma.actual.toUpperCase() }}</span>
    <template v-else>
      <i aria-hidden="true" class="pi pi-language"></i><span :lang="otro">{{ nombre(otro) }}</span>
    </template>
  </button>

  <fieldset v-else class="si-ajustes">
    <legend class="si-ajustes__titulo">{{ t('idioma.titulo') }}</legend>
    <div class="si-ajustes__opciones">
      <label v-for="i in IDIOMAS" :key="i" class="si-ajustes__opcion" :class="{ 'is-activa': idioma.actual === i }" :lang="i">
        <input type="radio" name="gr-idioma" :value="i" :checked="idioma.actual === i" @change="cambiarIdioma(i)" />
        <span>{{ nombre(i) }}</span>
      </label>
    </div>
    <p class="si-ajustes__ayuda">{{ t('idioma.ayuda') }}</p>
  </fieldset>
</template>

<script setup>
import { computed } from 'vue';
import { idioma, IDIOMAS, t, cambiarIdioma } from '../../i18n/index.js';

defineProps({ forma: { type: String, default: 'boton' } });

const otro = computed(() => (idioma.actual === 'es' ? 'en' : 'es'));
const nombre = (i) => t('idioma.nombre.' + i);
const etiqueta = computed(() => t('idioma.actual', { nombre: nombre(idioma.actual) }) + '. ' + t('idioma.cambiarA', { nombre: nombre(otro.value) }));
</script>

<style scoped>
.si__codigo {
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  line-height: 1;
}

.si-ajustes {
  display: grid;
  gap: 10px;
  margin: 0;
  padding: 0;
  border: 0;
  min-width: 0;
}

.si-ajustes__titulo {
  padding: 0;
  margin-bottom: 10px;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--gd-ink-3);
}

.si-ajustes__opciones {
  display: grid;
  grid-template-columns: 1fr 1fr;
  border: 1px solid var(--gd-rule-strong);
  border-radius: 2px;
}

.si-ajustes__opcion {
  position: relative;
  display: grid;
  place-items: center;
  min-height: 44px;
  font-size: 0.9375rem;
  color: var(--gd-ink-2);
  cursor: pointer;
  transition: color var(--gd-t-estado) ease, background-color var(--gd-t-estado) ease;
}

.si-ajustes__opcion + .si-ajustes__opcion {
  border-left: 1px solid var(--gd-rule-strong);
}

.si-ajustes__opcion.is-activa {
  background: var(--gd-ink);
  color: var(--gd-ground);
}

.si-ajustes__opcion input {
  position: absolute;
  inset: 0;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}

.si-ajustes__opcion:has(input:focus-visible) {
  outline: 2px solid var(--gd-brass);
  outline-offset: 2px;
}

@media (hover: hover) {
  .si-ajustes__opcion:not(.is-activa):hover {
    color: var(--gd-ink);
    background: color-mix(in srgb, var(--gd-ink) 6%, transparent);
  }
}

.si-ajustes__ayuda {
  margin: 0;
  font-size: 0.8125rem;
  line-height: 1.5;
  color: var(--gd-ink-3);
}

@media (prefers-reduced-motion: reduce) {
  .si-ajustes__opcion {
    transition: none;
  }
}
</style>
