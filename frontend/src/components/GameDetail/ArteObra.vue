<template>
  <div class="ao" data-expo="foto" data-tema-ancla :style="fondo">
    <img v-if="previa" class="ao__previa" :class="{ 'es-recorte': recorte }" :src="previa" alt="" aria-hidden="true"
      decoding="sync" data-obra-previa />
    <GameImage :src="src" :alt="alt" eager width="1920" height="1080" class="ao__obra" :class="{ 'is-lista': lista }"
      @load="mostrar" @error="fallo = true" />
  </div>
</template>

<script setup>
import { ref } from 'vue';
import GameImage from '../Image/GameImage.vue';
import { esperarVuelo, esRecorte } from '../../utils/viajeObra.js';

// La obra de la entrada. Si se llega desde una lista, su miniatura (ya
// descargada) ocupa el sitio hasta que la imagen grande esta lista.
const props = defineProps({
  src: { type: String, default: null },
  alt: { type: String, default: '' },
  miniatura: { type: String, default: null }
});

// la miniatura no cambia aunque luego lleguen los datos completos
const previa = props.miniatura;
const recorte = esRecorte(previa);
// detras, la misma sin reducir: si el scroll encoge la obra antes de que
// llegue la grande, no se ven huecos a los lados
const fondo = recorte ? { backgroundImage: 'url("' + previa + '")' } : null;
const lista = ref(!previa);
const fallo = ref(false);

async function mostrar() {
  if (lista.value) return;
  await esperarVuelo();
  // si la grande falla, vale mas la miniatura que el dibujo de repuesto
  if (!fallo.value) lista.value = true;
}
</script>

<style scoped>
.ao {
  position: absolute;
  inset: 0;
  transform-origin: 50% 50%;
  background: center / cover no-repeat;
}

.ao__previa,
.ao__obra {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.ao__obra {
  opacity: 0;
  transition: opacity 420ms ease-out;
}

.ao__obra.is-lista {
  opacity: 1;
}

/* el recorte 3:2 llena la caja con mas zoom que el original: asi el paso de
   uno a otro apenas se nota */
@media (prefers-reduced-motion: no-preference) {
  .ao__previa.es-recorte {
    transform: scale(0.88);
  }
}
</style>
