<template>
  <div class="aviso-carga" role="status">
    <span class="aviso-carga__linea" aria-hidden="true"></span>
    <span>{{ texto }}</span>
  </div>
</template>

<script setup>
// Linea de laton que recorre su carril y una frase: la pagina esta esperando
// datos, no se ha quedado colgada
defineProps({
  texto: { type: String, required: true }
});
</script>

<style scoped>
.aviso-carga {
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 14px;
  font-size: 0.9375rem;
  color: var(--gd-ink-2);
}

.aviso-carga__linea {
  width: 120px;
  height: 2px;
  overflow: hidden;
  background: var(--gd-rule);
}

.aviso-carga__linea::after {
  content: '';
  display: block;
  width: 40%;
  height: 100%;
  background: var(--gd-brass);
  animation: aviso-carga 1.3s var(--gd-ease) infinite;
}

@keyframes aviso-carga {
  from { transform: translateX(-100%); }
  to { transform: translateX(250%); }
}

@media (prefers-reduced-motion: reduce) {
  .aviso-carga__linea::after {
    width: 100%;
    animation: none;
  }
}
</style>
