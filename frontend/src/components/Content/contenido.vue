<template>
  <div class="catalog card-world">
    <header class="cat-head cat-shell">
      <h1 id="cat-title" class="cat-title">{{ titulo }}</h1>
      <p class="cat-sub" aria-live="polite">
        {{ loading ? $t('catalogo.cargando') : (fallo ? '' : textoTotal) }}
        <template v-if="game_name && !loading && !fallo">
          <span aria-hidden="true">·</span>
          <button type="button" class="cat-link" @click="limpiarBusqueda">{{ $t('catalogo.limpiarBusqueda') }}</button>
        </template>
      </p>
    </header>

    <div class="cat-tools" data-barra-fija>
      <div class="cat-shell">
        <FilterPanel :filters="filters" @apply="aplicarFiltros" @clear="limpiarFiltros">
          <div class="cat-switch" role="group" :aria-label="$t('catalogo.vista')">
            <button type="button" class="cat-switch__btn" :aria-pressed="vista === 'grid'" @click="cambiarVista('grid')">
              <i aria-hidden="true" class="pi pi-th-large"></i>
              <span class="cat-switch__label">{{ $t('catalogo.rejilla') }}</span>
            </button>
            <button type="button" class="cat-switch__btn" :aria-pressed="vista === 'checklist'" @click="cambiarVista('checklist')">
              <i aria-hidden="true" class="pi pi-list"></i>
              <span class="cat-switch__label">{{ $t('catalogo.lista') }}</span>
            </button>
          </div>
        </FilterPanel>
      </div>
    </div>

    <section class="cat-shell cat-results" aria-labelledby="cat-title" :aria-busy="loading">

      <!-- Cargando sin nada en la pared; si ya hay obras se quedan hasta que
           llegan las nuevas y entonces se reordenan -->
      <ul v-if="sinObras && vista === 'grid'" class="cat-grid" aria-hidden="true">
        <li v-for="n in 10" :key="n" class="cat-skel">
          <Skeleton class="cat-skel__art" radius="0" />
          <Skeleton width="78%" height="1.1rem" radius="2px" />
          <Skeleton width="40%" height="0.8rem" radius="2px" />
        </li>
      </ul>
      <div v-else-if="sinObras" class="cat-table-skel" aria-hidden="true">
        <Skeleton v-for="n in 10" :key="n" width="100%" height="56px" radius="0" />
      </div>

      <!-- Rejilla: la pared de la sala -->
      <TransitionGroup v-else-if="vista === 'grid'" ref="pared" tag="ul" name="pared" class="cat-grid" :class="{ 'is-espera': loading }"
        :aria-hidden="games.length === 0 || null" :appear="aparece" @before-leave="soltarHueco">
        <li v-for="(game, i) in games" :key="game.id" :style="{ '--turno': Math.min(i, 11) }">
          <MiniCard
            :game="game"
            :status="statuses.get(game.id) || null"
            :favorite="favorites.has(game.id)"
            show-favorite
            :can-change-status="puedeCambiarEstado(game)"
            @toggle-favorite="alternarFavorito"
            @update:status="manejarActualizacionEstado"
          />
        </li>
      </TransitionGroup>

      <!-- Lista: el inventario de la sala -->
      <div v-else-if="games.length" class="cat-table-wrap" :class="{ 'is-espera': loading }">
        <table class="cat-table">
          <caption class="sr-only">{{ $t('catalogo.leyenda', { total: textoTotal, pagina: $n(currentPage) }) }}</caption>
          <thead>
            <tr>
              <th scope="col" :aria-sort="ariaSort('name')">
                <button type="button" class="cat-sort" @click="ordenarPor('name')">
                  {{ $t('catalogo.col.juego') }}
                  <i aria-hidden="true" class="pi" :class="iconoOrden('name')"></i>
                </button>
              </th>
              <th scope="col" :aria-sort="ariaSort('released')">
                <button type="button" class="cat-sort" @click="ordenarPor('released')">
                  {{ $t('catalogo.col.salida') }}
                  <i aria-hidden="true" class="pi" :class="iconoOrden('released')"></i>
                </button>
              </th>
              <th scope="col" :aria-sort="ariaSort('metacritic')">
                <button type="button" class="cat-sort" @click="ordenarPor('metacritic')">
                  {{ $t('catalogo.col.metacritic') }}
                  <i aria-hidden="true" class="pi" :class="iconoOrden('metacritic')"></i>
                </button>
              </th>
              <th scope="col">{{ $t('catalogo.col.estado') }}</th>
              <th scope="col"><span class="sr-only">{{ $t('catalogo.col.acciones') }}</span></th>
            </tr>
          </thead>
          <TransitionGroup ref="filas" tag="tbody" name="fila" :appear="aparece">
            <tr v-for="(game, i) in games" :key="game.id" class="cat-row cw-frame" :style="{ '--turno': Math.min(i, 11) }"
              :class="statuses.get(game.id) ? 'cw-frame--' + statuses.get(game.id) : ''">
              <td class="cat-row__game">
                <router-link v-obra="game" :to="'/game/' + game.id" class="cat-row__link">
                  <span v-cuelga="game.id" class="cat-row__hang">
                    <span class="cat-row__thumb"><GameImage :src="game.imge_url" alt="" variant="crop" width="600" height="400" /></span>
                  </span>
                  <span class="cat-row__name">{{ game.name }}</span>
                </router-link>
              </td>
              <td class="cat-row__date">{{ formatearFecha(game.release_date) }}</td>
              <td class="cat-row__mc">
                <span v-if="game.metacritic" class="cw-mc cat-mc" :class="claseMetacritic(game.metacritic)">{{ game.metacritic }}</span>
                <span v-else class="cat-muted"><span aria-hidden="true">—</span><span class="sr-only">{{ $t('catalogo.sinNota') }}</span></span>
              </td>
              <td class="cat-row__owned">
                <span v-if="statuses.get(game.id)" class="cat-status">
                  <StatusIcon :status="statuses.get(game.id)" />
                  {{ STATUS_META[statuses.get(game.id)].label }}
                </span>
                <span v-else-if="favorites.has(game.id)" class="cat-muted">{{ $t('catalogo.enGaleria') }}</span>
                <span v-else class="cat-muted"><span aria-hidden="true">—</span><span class="sr-only">{{ $t('catalogo.fueraGaleria') }}</span></span>
              </td>
              <td class="cat-row__actions">
                <div class="cat-row__status">
                  <button v-if="puedeCambiarEstado(game)" type="button" class="cat-icon-btn"
                    aria-haspopup="menu" :aria-expanded="menuEstadoAbierto === game.id"
                    :aria-label="$t('catalogo.cambiarEstado', { nombre: game.name })" @click="alternarMenuEstado(game.id)">
                    <i aria-hidden="true" class="pi pi-bookmark"></i>
                  </button>
                  <Transition name="gsd">
                    <div v-if="menuEstadoAbierto === game.id" class="cat-row__menu">
                      <GameStatusDropdown
                        :game-id="game.id"
                        :current-status="statuses.get(game.id) || null"
                        @close="menuEstadoAbierto = null"
                        @update:status="manejarActualizacionEstado"
                      />
                    </div>
                  </Transition>
                </div>
                <button v-cuelga.latido="game.id" type="button" class="cat-icon-btn" :aria-pressed="favorites.has(game.id)"
                  :aria-label="$t(favorites.has(game.id) ? 'catalogo.quitar' : 'catalogo.anadir', { nombre: game.name })"
                  @click="alternarFavorito(game.id)">
                  <i aria-hidden="true" :class="favorites.has(game.id) ? 'pi pi-heart-fill' : 'pi pi-heart'"></i>
                </button>
              </td>
            </tr>
          </TransitionGroup>
        </table>
      </div>

      <!-- No ha llegado respuesta: no es lo mismo que no haber juegos -->
      <div v-if="fallo && !loading" class="cat-fallo" role="alert">
        <p class="cat-empty__title">{{ $t('catalogo.fallo.titulo') }}</p>
        <p class="cat-empty__text">{{ $t('catalogo.fallo.texto') }}</p>
        <div class="cat-empty__actions">
          <button type="button" class="cat-btn" @click="cargarPagina(currentPage)">{{ $t('catalogo.fallo.reintentar') }}</button>
        </div>
      </div>

      <!-- Sin resultados -->
      <div v-else-if="!sinObras && games.length === 0" class="cat-empty">
        <MarcoVacio class="cat-empty__marco" />
        <div class="cat-empty__copy">
          <p class="cat-empty__title">{{ $t('catalogo.vacio.titulo') }}</p>
          <p v-if="game_name" class="cat-empty__text">{{ $t(tieneFiltrosActivos ? 'catalogo.vacio.busquedaFiltros' : 'catalogo.vacio.busqueda', { busqueda: game_name }) }}</p>
          <p v-else class="cat-empty__text">{{ $t('catalogo.vacio.filtros') }}</p>
          <div class="cat-empty__actions">
            <button v-if="tieneFiltrosActivos" type="button" class="cat-btn" @click="limpiarFiltros">{{ $t('catalogo.limpiarFiltros') }}</button>
            <button v-if="game_name" type="button" class="cat-btn" @click="limpiarBusqueda">{{ $t('catalogo.limpiarBusqueda') }}</button>
          </div>
        </div>
      </div>

      <Pagination
        v-if="!sinObras && games.length && totalPaginas > 1"
        :current-page="currentPage"
        :total-pages="totalPaginas"
        @update:current-page="cargarPagina"
      />
    </section>
  </div>
</template>

<script>
import contenido from "./script_contenido.js";
import FilterPanel from "../Filters/FilterPanel.vue";
import Pagination from "../Pagination/Pagination.vue";
import Skeleton from "../Skeleton/Skeleton.vue";
import GameImage from "../Image/GameImage.vue";
import MiniCard from "../CardWorld/MiniCard.vue";
import GameStatusDropdown from "../Cards/GameStatusDropdown.vue";
import StatusIcon from "../CardWorld/StatusIcon.vue";
import MarcoVacio from "../CardWorld/MarcoVacio.vue";

export default {
    name: "Catalog",
    components: { FilterPanel, Pagination, Skeleton, GameImage, MiniCard, GameStatusDropdown, StatusIcon, MarcoVacio },
    ...contenido
};
</script>

<style scoped src="./style_contenido.css"></style>
