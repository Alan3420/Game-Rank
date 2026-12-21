<template>
  <!-- Los dos textos ocupan la misma celda: el boton mide lo que el mas largo
       y no cambia de ancho al copiar. Se ven por turnos y la lectura de
       pantalla oye solo el texto oculto, que anuncia el cambio. -->
  <span class="ec" :class="{ 'is-hecho': hecho }">
    <span class="ec__fila ec__antes" aria-hidden="true">
      <i v-if="icono" class="pi" :class="icono"></i>{{ texto }}
    </span>
    <span class="ec__fila ec__despues" aria-hidden="true">
      <svg class="ec__check" viewBox="0 0 16 16" width="14" height="14" focusable="false">
        <path d="M3 8.6l3.1 3L13 4.6" pathLength="1" />
      </svg>{{ textoHecho }}
    </span>
    <span class="sr-only" aria-live="polite">{{ hecho ? textoHecho : texto }}</span>
  </span>
</template>

<script setup>
defineProps({
  hecho: { type: Boolean, default: false },
  texto: { type: String, required: true },
  textoHecho: { type: String, required: true },
  icono: { type: String, default: '' },
});
</script>

<style>
.ec {
  display: inline-grid;
}

.ec__fila {
  grid-area: 1 / 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  white-space: nowrap;
  transition: opacity var(--gd-t-salida) ease, translate var(--gd-t-salida) ease;
}

/* al copiar: lo de antes sube y se va, lo hecho llega desde abajo un poco
   despues y el check se dibuja; al volver, sin redibujar nada */
.ec__despues {
  opacity: 0;
  translate: 0 4px;
}

.ec.is-hecho .ec__antes {
  opacity: 0;
  translate: 0 -4px;
}

.ec.is-hecho .ec__despues {
  opacity: 1;
  translate: none;
  transition: opacity var(--gd-t-estado) ease 90ms, translate var(--gd-t-capa) var(--gd-ease) 90ms;
}

.ec__check {
  flex-shrink: 0;
}

.ec__check path {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  /* al volver se borra cuando ya no se ve */
  transition: stroke-dashoffset 0s linear var(--gd-t-salida);
}

.ec.is-hecho .ec__check path {
  stroke-dashoffset: 0;
  transition: stroke-dashoffset var(--gd-t-capa) var(--gd-ease) 150ms;
}

@media (prefers-reduced-motion: reduce) {
  .ec__fila,
  .ec.is-hecho .ec__despues,
  .ec.is-hecho .ec__check path {
    transition: none;
  }
}
</style>
