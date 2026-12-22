<template>
  <article ref="raiz" class="pz cw-frame" :class="[status ? `cw-frame--${status}` : '', { 'pz--menu': menuAbierto }]"
    @keydown.esc="cerrarMenu">
    <component :is="game.id ? 'router-link' : 'div'" v-obra="game" :to="game.id ? '/game/' + game.id : undefined" class="pz__link">
      <span v-cuelga="game.id" class="pz__hang">
        <span class="pz__art">
          <GameImage :src="game.imge_url" alt="" variant="crop" width="600" height="400" />
        </span>
      </span>
      <span class="pz__name">{{ game.name }}</span>
    </component>

    <div class="pz__foot">
      <p class="pz__meta">
        <span class="pz__year">{{ anio || 'TBA' }}</span>
        <span v-if="game.metacritic" class="cw-mc pz__mc" :class="claseMetacritic(game.metacritic)">
          <span class="sr-only">Metacritic </span>{{ game.metacritic }}
        </span>
        <span v-if="status && showStatusLabel" class="pz__status">
          <StatusIcon :status="status" />
          {{ STATUS_META[status].label }}
        </span>
      </p>

      <div v-if="canChangeStatus || showFavorite" class="pz__actions">
        <button
          v-if="canChangeStatus"
          ref="botonEstado"
          type="button"
          class="pz__btn pz__btn--status"
          aria-haspopup="menu"
          :aria-expanded="menuAbierto"
          :aria-label="$t('catalogo.cambiarEstado', { nombre: game.name })"
          @click="alternarMenu"
        >
          <i aria-hidden="true" class="pi pi-bookmark"></i>
        </button>
        <button
          v-if="showFavorite"
          v-cuelga.latido="game.id"
          type="button"
          class="pz__btn"
          :aria-pressed="favorite"
          :aria-label="$t(favorite ? 'catalogo.quitar' : 'catalogo.anadir', { nombre: game.name })"
          @click="$emit('toggle-favorite', game.id)"
        >
          <i aria-hidden="true" :class="favorite ? 'pi pi-heart-fill' : 'pi pi-heart'"></i>
        </button>
      </div>
    </div>

    <Transition name="gsd">
      <div v-if="menuAbierto" class="pz__menu" :class="{ 'pz__menu--abajo': menuAbajo, 'pz__menu--izq': menuIzquierda }">
        <GameStatusDropdown
          :game-id="game.id"
          :current-status="status"
          @close="menuAbierto = false"
          @update:status="$emit('update:status', $event)"
        />
      </div>
    </Transition>
  </article>
</template>

<script setup>
import { cerrarConAtras } from '../../utils/atras.js';
import { ref, computed, watch, onBeforeUnmount } from 'vue';
import GameImage from '../Image/GameImage.vue';
import GameStatusDropdown from '../Cards/GameStatusDropdown.vue';
import StatusIcon from './StatusIcon.vue';
import { STATUS_META } from '../../utils/statusMeta.js';
import { claseMetacritic } from '../../utils/metacritic.js';

// Pieza de galeria: la portada colgada con su cartela debajo (nombre,
// año, Metacritic y estado). La comparten catalogo, perfil, Home y la
// saga de la ficha. El estado tiñe el texto del sello, no la pieza.

const props = defineProps({
  game: { type: Object, required: true },
  status: { type: String, default: null },
  favorite: { type: Boolean, default: false },
  showFavorite: { type: Boolean, default: false },
  // Muestra el boton y el menu de estado (solo favoritos ya lanzados)
  canChangeStatus: { type: Boolean, default: false },
  // En las salas del perfil el estado ya lo dice la sala
  showStatusLabel: { type: Boolean, default: true }
});

defineEmits(['toggle-favorite', 'update:status']);

const raiz = ref(null);
const botonEstado = ref(null);
const menuAbierto = ref(false);
const menuAbajo = ref(false);
const menuIzquierda = ref(false);

const anio = computed(function () {
  return props.game.release_date ? String(props.game.release_date).slice(0, 4) : '';
});

// El menu se abre hacia arriba; si no cabe bajo la cabecera y las barras
// fijas de la vista (marcadas con data-barra-fija), se abre hacia abajo. Alineado a la derecha de la
// pieza; si asi se saldria por la izquierda, se alinea a la izquierda
var ALTO_MENU = 330;
var ANCHO_MENU = 248;

function alternarMenu() {
  if (!menuAbierto.value && botonEstado.value) {
    var cabecera = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sh-head')) || 72;
    var alto = botonEstado.value.getBoundingClientRect().top;
    var techo = cabecera;
    document.querySelectorAll('[data-barra-fija]').forEach(function (barra) {
      var borde = barra.getBoundingClientRect().bottom;
      if (borde <= alto) techo = Math.max(techo, borde);
    });
    var arriba = alto - techo - 12;
    menuAbajo.value = arriba < ALTO_MENU;
    var caja = raiz.value.getBoundingClientRect();
    menuIzquierda.value = caja.right - ANCHO_MENU < 8;
  }
  menuAbierto.value = !menuAbierto.value;
}

function cerrarMenu() {
  if (!menuAbierto.value) return;
  menuAbierto.value = false;
  if (botonEstado.value) botonEstado.value.focus();
}

// El menu se cierra al pulsar fuera de la pieza
function cerrarSiFuera(evento) {
  if (raiz.value && !raiz.value.contains(evento.target)) {
    menuAbierto.value = false;
  }
}

cerrarConAtras(function () { return menuAbierto.value; }, function () { menuAbierto.value = false; });

watch(menuAbierto, function (abierto) {
  if (abierto) {
    document.addEventListener('mousedown', cerrarSiFuera);
  } else {
    document.removeEventListener('mousedown', cerrarSiFuera);
  }
});

onBeforeUnmount(function () {
  document.removeEventListener('mousedown', cerrarSiFuera);
});
</script>

<style scoped>
.pz {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.pz--menu {
  z-index: 30;
}

.pz__link {
  display: flex;
  flex-direction: column;
  gap: 14px;
  color: var(--gd-ink);
  text-decoration: none;
}

/* el clavo queda arriba: de ahi se balancea al colgarse */
.pz__hang {
  position: relative;
  display: block;
  transform-origin: 50% -6px;
  transition: transform 420ms var(--gd-ease);
}

/* la portada cuelga de la pared: sombra con caida, no halo */
.pz__art {
  display: block;
  aspect-ratio: 3 / 2;
  overflow: hidden;
  background: var(--gd-skel);
  box-shadow: 0 18px 30px -20px rgba(0, 0, 0, 0.7), 0 2px 4px rgba(0, 0, 0, 0.12);
  transition: box-shadow 420ms var(--gd-ease);
}

.pz__art :deep(img) {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 700ms var(--gd-ease);
}

.pz__name {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  overflow: hidden;
  font-family: var(--gd-font-display);
  font-size: 1.1875rem;
  font-weight: 400;
  line-height: 1.15;
  text-wrap: balance;
  overflow-wrap: anywhere;
  text-decoration: underline;
  text-decoration-color: transparent;
  text-decoration-thickness: 1px;
  text-underline-offset: 4px;
  transition: text-decoration-color var(--gd-t-estado) ease;
}

.pz__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 32px;
  margin-top: -4px;
}

.pz__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 10px;
  min-width: 0;
  margin: 0;
  color: var(--gd-ink-3);
  font-size: 0.8125rem;
  font-variant-numeric: tabular-nums;
}

.pz__mc {
  min-width: 0;
  padding: 0 5px;
  border-radius: 2px;
  font-family: var(--gd-font-text);
  font-size: 0.75rem;
  font-weight: 700;
  line-height: 1.5;
}

.pz__status {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--gd-frame);
  font-weight: 600;
}

.pz__status .status-icon {
  width: 1.1em;
  height: 1.1em;
}

.pz__actions {
  display: flex;
  flex-shrink: 0;
  gap: 2px;
  margin-right: -6px;
}

.pz__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--gd-ink-3);
  cursor: pointer;
  transition: background-color var(--gd-t-estado) ease, color var(--gd-t-estado) ease, transform var(--gd-t-estado) var(--gd-ease);
}

.pz__btn .pi {
  font-size: 0.9375rem;
}

.pz__btn[aria-pressed="true"],
.pz__btn[aria-expanded="true"] {
  color: var(--gd-ink);
}

.pz__btn[aria-pressed="true"] .pi-heart-fill {
  color: var(--gd-brass);
}

.pz__btn--status {
  color: var(--gd-frame);
}

.pz:not([class*="cw-frame--"]) .pz__btn--status {
  color: var(--gd-ink-3);
}

.pz__btn:active {
  transform: scale(0.9);
}

.pz__menu {
  position: absolute;
  right: 0;
  bottom: 44px;
  z-index: 40;
  transform-origin: bottom right;
}

.pz__menu--izq {
  right: auto;
  left: 0;
}

.pz__menu--abajo.pz__menu--izq {
  transform-origin: top left;
}

.pz__menu--abajo {
  top: calc(100% + 4px);
  bottom: auto;
  transform-origin: top right;
}

.gsd-enter-active {
  transition: opacity 160ms var(--gd-ease), transform var(--gd-t-estado) var(--gd-ease);
}

.gsd-leave-active {
  transition: opacity 100ms ease;
}

.gsd-enter-from {
  opacity: 0;
  transform: scale(0.96);
}

.gsd-leave-to {
  opacity: 0;
}

@media (hover: hover) and (pointer: fine) {
  .pz__link:hover .pz__hang {
    transform: translateY(-4px);
  }

  .pz__link:hover .pz__art {
    box-shadow: 0 28px 40px -22px rgba(0, 0, 0, 0.75), 0 4px 8px rgba(0, 0, 0, 0.14);
  }

  .pz__link:hover .pz__art :deep(img) {
    transform: scale(1.035);
  }

  .pz__link:hover .pz__name {
    text-decoration-color: currentColor;
  }

  .pz__btn:hover {
    background: var(--gd-face);
    color: var(--gd-ink);
  }
}

.pz__link:focus-visible {
  outline: none;
}

.pz__link:focus-visible .pz__art {
  outline: 2px solid var(--gd-focus);
  outline-offset: 4px;
}

.pz__link:focus-visible .pz__name {
  text-decoration-color: currentColor;
}

@media (max-width: 480px) {
  .pz__name {
    font-size: 1.0625rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .pz__hang,
  .pz__art,
  .pz__art :deep(img) {
    transition: none;
  }

  @media (hover: hover) and (pointer: fine) {
    .pz__link:hover .pz__hang,
    .pz__link:hover .pz__art :deep(img) {
      transform: none;
    }
  }
}

/* con el dedo: 40x44 */
@media (pointer: coarse) {
  .pz__foot {
    min-height: 44px;
  }

  .pz__btn {
    width: 40px;
    height: 44px;
  }

  .pz__actions {
    margin-right: -10px;
  }

  .pz__menu:not(.pz__menu--abajo) {
    bottom: 52px;
  }
}
</style>
