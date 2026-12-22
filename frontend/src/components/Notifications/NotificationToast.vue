<template>
  <Teleport to="body">
    <!-- regiones vivas fijas: el lector de pantalla anuncia aqui; la pila
         visual de abajo no es una region viva para no leerlo dos veces -->
    <div class="sr-only" role="status" aria-live="polite">{{ notificaciones.state.anuncio }}</div>
    <div class="sr-only" role="alert">{{ notificaciones.state.alerta }}</div>

    <section class="toast-stack cw-scope" :aria-label="t('comun.aviso.region')"
      @mouseenter="notificaciones.pausar" @mouseleave="notificaciones.reanudar"
      @focusin="notificaciones.pausar" @focusout="alSalirFoco">
      <TransitionGroup name="toast">
        <div v-for="item in notificaciones.state.items" :key="item.id" v-deslizable="item.id" class="toast" :class="`toast-${item.type}`">
          <i aria-hidden="true" class="pi toast-icon" :class="item.icon"></i>
          <div class="toast-body">
            <p class="toast-title">{{ item.title }}</p>
            <p class="toast-message">{{ item.message }}</p>
            <button v-if="item.accion" type="button" class="toast-accion" @click="item.accion.hacer">{{ item.accion.texto }}</button>
          </div>
          <button type="button" class="toast-close" @click="notificaciones.remove(item.id)"
            :aria-label="t('comun.aviso.descartar', { titulo: item.title })">
            <i aria-hidden="true" class="pi pi-times"></i>
          </button>
        </div>
      </TransitionGroup>
    </section>
  </Teleport>
</template>

<script setup>
import { notificaciones } from '../../store/notificaciones';
import { t } from '../../i18n/index.js';
import { deslizarParaDescartar } from '../../utils/deslizarAviso.js';

// con el dedo, un aviso se aparta hacia un lado; mientras se arrastra no corre
// su tiempo
const vDeslizable = {
  mounted(el, { value }) {
    el._suelta = deslizarParaDescartar(el, {
      alEmpezar: notificaciones.pausar,
      alSoltar: notificaciones.reanudar,
      alDescartar() {
        notificaciones.remove(value);
        notificaciones.reanudar();
      },
    });
  },
  unmounted(el) {
    if (el._suelta) el._suelta();
  },
};

// el foco sale de la pila (no solo de un aviso a otro): se reanuda
function alSalirFoco(evento) {
  if (!evento.currentTarget.contains(evento.relatedTarget)) {
    notificaciones.reanudar();
  }
}
</script>

<style scoped src="./styles_NotificationToast.css"></style>
