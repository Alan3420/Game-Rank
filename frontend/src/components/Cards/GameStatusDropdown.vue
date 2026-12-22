<template>
    <div class="gsd-panel cw-scope" ref="panelRef" @click.stop @keydown="alPulsarTecla"
        role="menu" aria-labelledby="gsd-caption">
        <p id="gsd-caption" class="gsd-caption">{{ $t('comun.menuEstado.titulo') }}</p>

        <button
            v-for="key in STATUS_LIST"
            :key="key"
            type="button"
            role="menuitemradio"
            :aria-checked="currentStatus === key"
            tabindex="-1"
            class="gsd-option cw-frame"
            :class="['cw-frame--' + key, { 'is-active': currentStatus === key }]"
            @click.stop="manejarSeleccionEstado(key)"
            :disabled="loading"
        >
            <StatusIcon :status="key" class="gsd-icon" />
            <span class="gsd-text">
                <span class="gsd-label">{{ STATUS_META[key].label }}</span>
                <span class="gsd-desc">{{ STATUS_META[key].desc }}</span>
            </span>
            <i aria-hidden="true" v-if="loading && pendiente === key" class="pi pi-spin pi-spinner gsd-mark"></i>
            <i aria-hidden="true" v-else-if="currentStatus === key" class="pi pi-check gsd-mark"></i>
        </button>

        <template v-if="currentStatus">
            <div class="gsd-divider" role="separator"></div>
            <button
                type="button"
                role="menuitem"
                tabindex="-1"
                class="gsd-remove"
                @click.stop="manejarEliminacionEstado"
                :disabled="loading"
            >
                <i aria-hidden="true" v-if="loading && pendiente === 'quitar'" class="pi pi-spin pi-spinner"></i>
                {{ $t('comun.menuEstado.quitar') }}
            </button>
        </template>
    </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, nextTick } from 'vue';
import { STATUS_META, STATUS_LIST } from '../../utils/statusMeta.js';
import StatusIcon from '../CardWorld/StatusIcon.vue';
import { establecerEstadoDeJuego, eliminarEstadoDeJuego } from '../../services/user_game_status.js';
import { notificaciones } from '../../store/notificaciones.js';
import { t } from '../../i18n';

// Menu para asignar (o quitar) el estado de un juego. Emite "update:status"
// cuando el backend confirma el cambio y "close" cuando hay que ocultarse.
// Gestiona su propio teclado: flechas, Home/End, Escape y Tab.

const props = defineProps({
    gameId: { type: Number, required: true },
    currentStatus: { type: String, default: null }
});

const emit = defineEmits(['close', 'update:status']);

const panelRef = ref(null);
const loading = ref(false);
const pendiente = ref(null);
var disparador = null;

function opciones() {
    return panelRef.value ? Array.from(panelRef.value.querySelectorAll('[role^="menuitem"]')) : [];
}

function enfocar(indice) {
    var lista = opciones();
    if (!lista.length) return;
    var i = (indice + lista.length) % lista.length;
    lista[i].focus();
}

function alPulsarTecla(evento) {
    var lista = opciones();
    var actual = lista.indexOf(document.activeElement);

    if (evento.key === 'ArrowDown') {
        evento.preventDefault();
        enfocar(actual + 1);
    } else if (evento.key === 'ArrowUp') {
        evento.preventDefault();
        enfocar(actual - 1);
    } else if (evento.key === 'Home') {
        evento.preventDefault();
        enfocar(0);
    } else if (evento.key === 'End') {
        evento.preventDefault();
        enfocar(lista.length - 1);
    } else if (evento.key === 'Escape') {
        evento.preventDefault();
        evento.stopPropagation();
        emit('close');
    } else if (evento.key === 'Tab') {
        // un menu no es una parada de tabulacion: Tab lo cierra
        emit('close');
    }
}

function alClicEnDocumento(e) {
    if (panelRef.value && !panelRef.value.contains(e.target)) {
        emit('close');
    }
}

// El foco entra en la opcion activa (o la primera). El listener del
// documento va en setTimeout(0) para que el click que abrio el menu no
// lo cierre en el acto.
onMounted(async function () {
    disparador = document.activeElement;
    setTimeout(function () {
        document.addEventListener('mousedown', alClicEnDocumento);
    }, 0);
    await nextTick();
    var activa = props.currentStatus ? STATUS_LIST.indexOf(props.currentStatus) : 0;
    enfocar(activa);
});

// Si el foco seguia dentro del menu, vuelve al boton que lo abrio
onBeforeUnmount(function () {
    document.removeEventListener('mousedown', alClicEnDocumento);
    // un boton deshabilitado durante la carga suelta el foco al body
    var activo = document.activeElement;
    var dentro = panelRef.value && panelRef.value.contains(activo);
    var perdido = !activo || activo === document.body;
    if ((dentro || perdido) && disparador && disparador.isConnected && disparador.focus) {
        disparador.focus();
    }
});

// Pulsar el estado que ya estaba activo solo cierra el menu
async function manejarSeleccionEstado(estado) {

    if (loading.value || estado === props.currentStatus) {
        emit('close');
        return;
    }

    loading.value = true;
    pendiente.value = estado;

    try {
        await establecerEstadoDeJuego(props.gameId, estado);
        emit('update:status', { gameId: props.gameId, status: estado });
        notificaciones.success(t('comun.menuEstado.marcado', { estado: STATUS_META[estado].label.toLowerCase() }), { title: t('comun.menuEstado.guardado') });
        emit('close');

    } catch (error) {
        notificaciones.error(t('comun.menuEstado.noGuardado'), { title: t('comun.menuEstado.noGuardadoTitulo') });

    } finally {
        loading.value = false;
        pendiente.value = null;
    }
}

async function manejarEliminacionEstado() {

    if (loading.value) {
        return;
    }

    loading.value = true;
    pendiente.value = 'quitar';

    try {
        await eliminarEstadoDeJuego(props.gameId);
        emit('update:status', { gameId: props.gameId, status: null });
        notificaciones.success(t('comun.menuEstado.quitado'), { title: t('comun.menuEstado.quitadoTitulo') });
        emit('close');

    } catch (error) {
        notificaciones.error(t('comun.menuEstado.noQuitado'), { title: t('comun.menuEstado.noQuitadoTitulo') });

    } finally {
        loading.value = false;
        pendiente.value = null;
    }
}
</script>

<style scoped>
/* Cartela de estados: lista sobria sobre la cara de la galeria. El color
   de cada estado vive en su icono y en un filete a la izquierda de la
   opcion activa; nunca rellena la fila. */
.gsd-panel {
    width: 248px;
    padding: 8px 0;
    border: 1px solid var(--gd-rule);
    border-radius: 2px;
    background: var(--gd-face);
    box-shadow: var(--gd-raise);
    color: var(--gd-ink);
}

.gsd-caption {
    margin: 0;
    padding: 4px 16px 8px;
    color: var(--gd-ink-3);
    font-size: 0.75rem;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
}

.gsd-option {
    position: relative;
    display: grid;
    grid-template-columns: 20px 1fr 14px;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 52px;
    padding: 8px 16px;
    border: none;
    background: transparent;
    color: var(--gd-ink);
    text-align: left;
    cursor: pointer;
    transition: background-color var(--gd-t-estado) ease;
}

.gsd-option::before {
    content: '';
    position: absolute;
    top: 10px;
    bottom: 10px;
    left: 0;
    width: 2px;
    background: var(--gd-frame);
    opacity: 0;
    transition: opacity var(--gd-t-estado) ease;
}

.gsd-option.is-active::before {
    opacity: 1;
}

.gsd-option .gsd-icon {
    width: 18px;
    height: 18px;
    margin: 0;
    color: var(--gd-frame);
}

.gsd-text {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
}

.gsd-label {
    font-size: 0.9375rem;
    font-weight: 600;
    line-height: 1.2;
}

.gsd-desc {
    color: var(--gd-ink-3);
    font-size: 0.8125rem;
    line-height: 1.3;
}

.gsd-mark {
    color: var(--gd-ink-2);
    font-size: 0.75rem;
}

.gsd-option:focus-visible,
.gsd-remove:focus-visible {
    outline: 2px solid var(--gd-focus);
    outline-offset: -2px;
}

.gsd-option:disabled,
.gsd-remove:disabled {
    cursor: progress;
}

.gsd-option:disabled:not(.is-active) .gsd-text,
.gsd-option:disabled:not(.is-active) .gsd-icon {
    opacity: 0.55;
}

.gsd-divider {
    height: 1px;
    margin: 8px 16px;
    background: var(--gd-rule);
}

.gsd-remove {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    min-height: 44px;
    padding: 8px 16px;
    border: none;
    background: transparent;
    color: var(--gd-danger);
    font-size: 0.875rem;
    font-weight: 600;
    text-align: left;
    cursor: pointer;
    transition: background-color var(--gd-t-estado) ease;
}

@media (hover: hover) and (pointer: fine) {
    .gsd-option:hover:not(:disabled),
    .gsd-remove:hover:not(:disabled) {
        background: var(--gd-ground);
    }
}
</style>
