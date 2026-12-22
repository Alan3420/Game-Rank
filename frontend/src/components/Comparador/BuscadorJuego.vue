<template>
  <div class="bj" :class="{ 'is-open': abierto }">
    <label :for="idInput" class="sr-only">{{ etiqueta }}</label>
    <div class="bj__field">
      <i aria-hidden="true" class="pi pi-search bj__icon"></i>
      <input :id="idInput" ref="input" v-model="texto" type="text" class="bj__input" role="combobox"
        autocomplete="off" spellcheck="false" :placeholder="placeholder"
        aria-autocomplete="list" :aria-expanded="abierto" :aria-controls="idLista"
        :aria-activedescendant="activo >= 0 ? idLista + '-' + activo : null"
        @keydown.down.prevent="mover(1)" @keydown.up.prevent="mover(-1)"
        @keydown.enter.prevent="elegirActivo" @keydown.esc="cerrar(true)" @blur="alSalir" />
      <span v-if="buscando" class="bj__spin" aria-hidden="true"></span>
    </div>

    <ul v-show="abierto" :id="idLista" class="bj__list" role="listbox" :aria-label="etiqueta">
      <li v-for="(juego, i) in resultados" :id="idLista + '-' + i" :key="juego.id" role="option"
        class="bj__opt" :class="{ 'is-active': i === activo }" :aria-selected="i === activo"
        @mousedown.prevent="elegir(juego)" @mousemove="activo = i">
        <GameImage :src="juego.imge_url" variant="thumb" alt="" width="84" height="56" image-class="bj__thumb" />
        <span class="bj__name">{{ juego.name }}</span>
        <span class="bj__year">{{ juego.release_date ? juego.release_date.slice(0, 4) : '' }}</span>
      </li>
    </ul>
    <p class="sr-only" role="status" aria-live="polite">{{ anuncio }}</p>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue';
import GameImage from '../Image/GameImage.vue';
import { t } from '../../i18n';
import { obtenerJuegosFiltrados } from '../../services/catalog_filters.js';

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
const resultados = ref([]);
const activo = ref(-1);
const buscando = ref(false);
const anuncio = ref('');
const desplegado = ref(false);

let temporizador = null;
let turno = 0;

const abierto = computed(() => desplegado.value && resultados.value.length > 0);

watch(texto, (valor) => {
  clearTimeout(temporizador);
  const consulta = valor.trim();
  if (consulta.length < 2) {
    resultados.value = [];
    buscando.value = false;
    anuncio.value = '';
    return;
  }
  temporizador = setTimeout(() => buscar(consulta), 280);
});

async function buscar(consulta) {
  const mio = ++turno;
  buscando.value = true;
  try {
    const datos = await obtenerJuegosFiltrados(1, 7, { search: consulta });
    if (mio !== turno) return;
    const fuera = Array.isArray(props.excluir) ? props.excluir : [props.excluir];
    resultados.value = ((datos && datos.games) || []).filter((j) => !fuera.includes(j.id)).slice(0, 6);
    activo.value = resultados.value.length ? 0 : -1;
    desplegado.value = true;
    anuncio.value = resultados.value.length
      ? t('comparar.buscador.resultados', { n: resultados.value.length })
      : t('comparar.buscador.ninguno');
  } catch (e) {
    if (mio === turno) anuncio.value = t('comparar.buscador.fallo');
  } finally {
    if (mio === turno) buscando.value = false;
  }
}

function mover(paso) {
  if (!resultados.value.length) return;
  desplegado.value = true;
  const n = resultados.value.length;
  activo.value = (activo.value + paso + n) % n;
}

function elegir(juego) {
  emit('elegir', juego);
  texto.value = '';
  resultados.value = [];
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
onBeforeUnmount(() => clearTimeout(temporizador));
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

.bj__list {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  z-index: 20;
  margin: 0;
  padding: 6px;
  border: 1px solid var(--gd-rule-strong);
  border-radius: 2px;
  background: var(--gd-face);
  box-shadow: 0 24px 48px -24px rgb(0 0 0 / 0.55);
  list-style: none;
  transform-origin: top;
  animation: bj-abrir var(--gd-t-menu) var(--gd-ease) both;
}

.bj__opt {
  display: grid;
  grid-template-columns: 56px minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  min-height: 48px;
  padding: 6px 8px;
  border-radius: 2px;
  color: var(--gd-ink-2);
  cursor: pointer;
}

.bj__opt.is-active {
  background: color-mix(in srgb, var(--gd-brass) 14%, transparent);
  color: var(--gd-ink);
}

.bj__opt.is-active .bj__year {
  color: var(--gd-ink-2);
}

.bj__opt :deep(.bj__thumb) {
  display: block;
  width: 56px;
  height: 36px;
  object-fit: cover;
  border: 1px solid var(--gd-rule);
}

.bj__name {
  overflow: hidden;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bj__year {
  font-size: 0.875rem;
  color: var(--gd-ink-3);
  font-variant-numeric: tabular-nums;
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

@keyframes bj-abrir {
  from { opacity: 0; transform: translateY(-4px) scaleY(0.98); }
  to { opacity: 1; transform: none; }
}

@media (prefers-reduced-motion: reduce) {
  .bj__list {
    animation: none;
  }

  .bj__spin {
    animation-duration: 2s;
  }
}
</style>
