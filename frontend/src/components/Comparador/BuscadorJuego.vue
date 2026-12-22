<template>
  <div class="bj" :class="{ 'is-open': abierto }">
    <label :for="idInput" class="sr-only">{{ etiqueta }}</label>
    <div class="bj__field">
      <i aria-hidden="true" class="pi pi-search bj__icon"></i>
      <input :id="idInput" ref="input" v-model="texto" type="text" class="bj__input" role="combobox"
        autocomplete="off" spellcheck="false" enterkeyhint="search" :placeholder="placeholder"
        aria-autocomplete="list" :aria-expanded="abierto" :aria-controls="idLista"
        :aria-activedescendant="activo >= 0 ? idLista + '-' + activo : null"
        @keydown.down.prevent="mover(1)" @keydown.up.prevent="mover(-1)"
        @keydown.enter.prevent="elegirActivo" @keydown.esc="cerrar(true)" @blur="alSalir"
        @beforeinput="quietoAlEscribir" />
      <span v-if="buscando" class="bj__spin" aria-hidden="true"></span>
    </div>

    <ListaSugerencias :visible="abierto" :resultados="resultados" :consulta="consulta" :activo="activo"
      :id-lista="idLista" :etiqueta="etiqueta" :min-ancho="380" :vacio="vacio" :texto-vacio="$t('comparar.buscador.ninguno')" :fallo="fallo"
      :texto-fallo="$t('comparar.buscador.fallo')" @elegir="elegir" @activar="activo = $event" />
    <p class="sr-only" role="status" aria-live="polite">{{ anuncio }}</p>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, nextTick } from 'vue';
import ListaSugerencias from '../Buscador/ListaSugerencias.vue';
import { useSugerencias } from '../Buscador/useSugerencias.js';
import { quietoAlEscribir } from '../../utils/quietoAlEscribir.js';
import { t } from '../../i18n';

// Combobox de busqueda (patron ARIA 1.2): escribir, flechas, Intro y Esc
const props = defineProps({
  // un id o una lista de ids que no deben salir en los resultados
  excluir: { type: [Number, Array], default: null },
  etiqueta: { type: String, default: () => t('comparar.buscador.etiqueta') },
  placeholder: { type: String, default: () => t('comparar.buscador.placeholder') },
  enfocar: { type: Boolean, default: false },
});
const emit = defineEmits(['elegir', 'cancelar']);

const uid = Math.random().toString(36).slice(2, 8);
const idInput = 'bj-in-' + uid;
const idLista = 'bj-list-' + uid;

const input = ref(null);
const texto = ref('');
const desplegado = ref(false);
const { resultados, consulta, buscando, fallo, vacio, activo, pedir, limpiar, mover: moverActivo } = useSugerencias({
  primeroActivo: true,
  excluir: () => props.excluir,
});

const abierto = computed(() => desplegado.value && (resultados.value.length > 0 || fallo.value || vacio.value));

const anuncio = computed(() => {
  if (fallo.value) return t('comparar.buscador.fallo');
  if (!consulta.value || buscando.value) return '';
  return resultados.value.length
    ? t('comparar.buscador.resultados', { n: resultados.value.length })
    : t('comparar.buscador.ninguno');
});

watch(texto, (valor) => {
  desplegado.value = true;
  pedir(valor);
});

function mover(paso) {
  if (!resultados.value.length) return;
  desplegado.value = true;
  moverActivo(paso);
}

function elegir(juego) {
  emit('elegir', juego);
  texto.value = '';
  limpiar();
  desplegado.value = false;
}

function elegirActivo() {
  if (abierto.value && activo.value >= 0) elegir(resultados.value[activo.value]);
}

function cerrar(conEscape) {
  if (abierto.value) {
    desplegado.value = false;
  } else if (conEscape) {
    emit('cancelar');
  }
}

function alSalir() {
  desplegado.value = false;
}

function enfocarCampo() {
  nextTick(() => input.value && input.value.focus({ preventScroll: true }));
}

onMounted(() => { if (props.enfocar) enfocarCampo(); });
// el hueco se monta antes de que cargue el juego de al lado
watch(() => props.enfocar, (si) => { if (si) enfocarCampo(); });
</script>

<style scoped>
.bj {
  position: relative;
  width: 100%;
}

.bj__field {
  position: relative;
  display: flex;
  align-items: center;
}

.bj__icon {
  position: absolute;
  left: 2px;
  font-size: 0.95rem;
  color: var(--gd-ink-3);
  pointer-events: none;
}

.bj__input {
  box-sizing: border-box;
  width: 100%;
  min-height: 48px;
  padding: 0 32px 0 28px;
  border: 0;
  border-bottom: 1px solid var(--gd-rule-strong);
  border-radius: 0;
  background: transparent;
  color: var(--gd-ink);
  font: inherit;
  font-size: 1.0625rem;
  transition: border-color var(--gd-t-estado) ease;
}

.bj__input::placeholder {
  color: var(--gd-ink-3);
}

/* foco: la linea inferior pasa a laton y gana grosor (2px en total) */
.bj__input:focus,
.bj__input:focus-visible {
  outline: none;
  border-bottom-color: var(--gd-brass);
  box-shadow: 0 1px 0 0 var(--gd-brass);
}

.bj__spin {
  position: absolute;
  right: 4px;
  width: 14px;
  height: 14px;
  border: 1.5px solid var(--gd-rule-strong);
  border-top-color: var(--gd-brass);
  border-radius: 50%;
  animation: bj-girar 700ms linear infinite;
}

@media (max-width: 420px) {
  .bj__input {
    padding-right: 20px;
    font-size: 0.9375rem;
  }

  .bj__spin {
    right: 0;
  }
}

@media (max-width: 340px) {
  .bj__input {
    padding-right: 12px;
  }
}

@keyframes bj-girar {
  to { transform: rotate(360deg); }
}


@media (prefers-reduced-motion: reduce) {
  .bj__spin {
    animation-duration: 2s;
  }
}
</style>
