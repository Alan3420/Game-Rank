<template>
  <div class="catalog card-world">
    <header class="cat-head cat-shell">
      <h1 id="cat-title" class="cat-title">{{ titulo }}</h1>
      <p class="cat-sub" aria-live="polite">
        {{ loading ? 'Loading games…' : textoTotal }}
        <template v-if="game_name && !loading">
          <span aria-hidden="true">·</span>
          <button type="button" class="cat-link" @click="limpiarBusqueda">Clear search</button>
        </template>
      </p>
    </header>

    <div class="cat-tools" data-barra-fija>
      <div class="cat-shell">
        <FilterPanel :filters="filters" @apply="aplicarFiltros" @clear="limpiarFiltros">
          <div class="cat-switch" role="group" aria-label="View">
            <button type="button" class="cat-switch__btn" :aria-pressed="vista === 'grid'" @click="cambiarVista('grid')">
              <i aria-hidden="true" class="pi pi-th-large"></i>
              <span class="cat-switch__label">Grid</span>
            </button>
            <button type="button" class="cat-switch__btn" :aria-pressed="vista === 'checklist'" @click="cambiarVista('checklist')">
              <i aria-hidden="true" class="pi pi-list"></i>
              <span class="cat-switch__label">List</span>
            </button>
          </div>
        </FilterPanel>
      </div>
    </div>

    <section class="cat-shell cat-results" aria-labelledby="cat-title" :aria-busy="loading">

      <!-- Cargando -->
      <ul v-if="loading && vista === 'grid'" class="cat-grid" aria-hidden="true">
        <li v-for="n in 10" :key="n" class="cat-skel">
          <Skeleton class="cat-skel__art" radius="0" />
          <Skeleton width="78%" height="1.1rem" radius="2px" />
          <Skeleton width="40%" height="0.8rem" radius="2px" />
        </li>
      </ul>
      <div v-else-if="loading" class="cat-table-skel" aria-hidden="true">
        <Skeleton v-for="n in 10" :key="n" width="100%" height="56px" radius="0" />
      </div>

      <!-- Sin resultados -->
      <div v-else-if="games.length === 0" class="cat-empty">
        <p class="cat-empty__title">Nothing on these walls.</p>
        <p v-if="game_name" class="cat-empty__text">No games match "{{ game_name }}"{{ tieneFiltrosActivos ? ' with these filters' : '' }}. Check the spelling or try a shorter name.</p>
        <p v-else class="cat-empty__text">No games match these filters. Remove one to widen the search.</p>
        <div class="cat-empty__actions">
          <button v-if="tieneFiltrosActivos" type="button" class="cat-btn" @click="limpiarFiltros">Clear filters</button>
          <button v-if="game_name" type="button" class="cat-btn" @click="limpiarBusqueda">Clear search</button>
        </div>
      </div>

      <!-- Rejilla: la pared de la sala -->
      <ul v-else-if="vista === 'grid'" class="cat-grid">
        <li v-for="game in games" :key="game.id">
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
      </ul>

      <!-- Lista: el inventario de la sala -->
      <div v-else class="cat-table-wrap">
        <table class="cat-table">
          <caption class="sr-only">{{ textoTotal }}, page {{ currentPage }}</caption>
          <thead>
            <tr>
              <th scope="col" :aria-sort="ariaSort('name')">
                <button type="button" class="cat-sort" @click="ordenarPor('name')">
                  Game
                  <i aria-hidden="true" class="pi" :class="iconoOrden('name')"></i>
                </button>
              </th>
              <th scope="col" :aria-sort="ariaSort('released')">
                <button type="button" class="cat-sort" @click="ordenarPor('released')">
                  Released
                  <i aria-hidden="true" class="pi" :class="iconoOrden('released')"></i>
                </button>
              </th>
              <th scope="col" :aria-sort="ariaSort('metacritic')">
                <button type="button" class="cat-sort" @click="ordenarPor('metacritic')">
                  Metacritic
                  <i aria-hidden="true" class="pi" :class="iconoOrden('metacritic')"></i>
                </button>
              </th>
              <th scope="col">Your status</th>
              <th scope="col"><span class="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="game in games" :key="game.id" class="cat-row cw-frame"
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
                <span v-else class="cat-muted"><span aria-hidden="true">—</span><span class="sr-only">No score</span></span>
              </td>
              <td class="cat-row__owned">
                <span v-if="statuses.get(game.id)" class="cat-status">
                  <StatusIcon :status="statuses.get(game.id)" />
                  {{ STATUS_META[statuses.get(game.id)].label }}
                </span>
                <span v-else-if="favorites.has(game.id)" class="cat-muted">In your gallery</span>
                <span v-else class="cat-muted"><span aria-hidden="true">—</span><span class="sr-only">Not in your gallery</span></span>
              </td>
              <td class="cat-row__actions">
                <div class="cat-row__status">
                  <button v-if="puedeCambiarEstado(game)" type="button" class="cat-icon-btn"
                    aria-haspopup="menu" :aria-expanded="menuEstadoAbierto === game.id"
                    :aria-label="'Change status of ' + game.name" @click="alternarMenuEstado(game.id)">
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
                  :aria-label="(favorites.has(game.id) ? 'Remove ' + game.name + ' from' : 'Add ' + game.name + ' to') + ' your gallery'"
                  @click="alternarFavorito(game.id)">
                  <i aria-hidden="true" :class="favorites.has(game.id) ? 'pi pi-heart-fill' : 'pi pi-heart'"></i>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <Pagination
        v-if="!loading && totalPaginas > 1"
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

export default {
    name: "Catalog",
    components: { FilterPanel, Pagination, Skeleton, GameImage, MiniCard, GameStatusDropdown, StatusIcon },
    ...contenido
};
</script>

<style scoped src="./style_contenido.css"></style>
