<template>
  <!-- Iconos propios de los estados, en trazo fino sobre una reticula de 24
       para convivir con los iconos de linea de PrimeIcons. Usan currentColor
       y se escalan con la fuente, asi que heredan tamaño y color de la vista. -->
  <svg class="status-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"
    fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
    <template v-if="status === 'jugando'">
      <path d="M7.5 6.5h9a4.5 4.5 0 0 1 4.4 3.6l.9 4.6a2.6 2.6 0 0 1-4.5 2.2L15.6 15H8.4l-1.7 1.9a2.6 2.6 0 0 1-4.5-2.2l.9-4.6a4.5 4.5 0 0 1 4.4-3.6z" />
      <path d="M8 9.5v3M6.5 11h3" />
      <path d="M15.6 10h.01M17.6 12h.01" stroke-width="2.4" />
    </template>
    <template v-else-if="status === 'pausado'">
      <circle cx="12" cy="12" r="9" />
      <path d="M10 8.8v6.4M14 8.8v6.4" />
    </template>
    <template v-else-if="status === 'completado'">
      <circle cx="12" cy="12" r="9" />
      <path d="M8.2 12.3l2.6 2.6 5-5.2" />
    </template>
    <template v-else>
      <!-- reloj de arena con la arena abajo: por jugar -->
      <path d="M6.5 3h11M6.5 21h11" />
      <path d="M7.5 3v2.6a4 4 0 0 0 1.8 3.3L12 10.8l2.7-1.9a4 4 0 0 0 1.8-3.3V3" />
      <path d="M7.5 21v-2.6a4 4 0 0 1 1.8-3.3L12 13.2l2.7 1.9a4 4 0 0 1 1.8 3.3V21" />
      <path d="M9.6 19.2h4.8" />
    </template>
  </svg>
</template>

<script setup>
defineProps({
  status: { type: String, required: true }
});
</script>

<style scoped>
/* a 1.3em el trazo pesa lo mismo que un glifo de PrimeIcons junto al texto */
.status-icon {
  display: inline-block;
  flex-shrink: 0;
  width: 1.3em;
  height: 1.3em;
  margin: -0.15em 0;
  vertical-align: -0.28em;
}
</style>
