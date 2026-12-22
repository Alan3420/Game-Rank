<template>
  <div class="admin card-world">
    <div class="ad-shell">

      <header class="ad-head">
        <div class="ad-head__text">
          <h1 class="ad-title">{{ $t('admin.comentarios') }} <span class="cw-count">{{ comentarios.length }}</span></h1>
        </div>
        <nav class="ad-nav" :aria-label="$t('admin.nav')">
          <router-link to="/admin/users" class="ad-nav__link">
            {{ $t('admin.usuarios') }}
          </router-link>
          <router-link to="/admin/comments" class="ad-nav__link" aria-current="page">
            {{ $t('admin.comentarios') }}
          </router-link>
        </nav>
      </header>

      <div class="ad-tools">
        <label class="ad-search">
          <i aria-hidden="true" class="pi pi-search"></i>
          <input v-model="filtro" type="search" name="filtro_comentarios" autocomplete="off"
            :aria-label="$t('admin.buscarComentarios')" :placeholder="$t('admin.buscarComentariosPh')" />
        </label>
        <p class="ad-tools__count" aria-live="polite">
          <template v-if="!loading">{{ $t('admin.deTotal', { n: $n(comentariosFiltrados.length), total: $n(comentarios.length) }) }}</template>
        </p>
      </div>

      <div v-if="loading" class="ad-page" aria-busy="true">
        <div class="ad-skel">
          <Skeleton v-for="n in 6" :key="n" width="100%" height="60px" radius="8px" />
        </div>
      </div>

      <div v-else-if="comentariosFiltrados.length > 0" class="ad-page">
        <table role="table" class="ad-table ad-table--comments">
          <thead role="rowgroup">
            <tr role="row">
              <th scope="col" role="columnheader">{{ $t('admin.col.usuario') }}</th>
              <th scope="col" role="columnheader">{{ $t('admin.col.juego') }}</th>
              <th scope="col" role="columnheader">{{ $t('admin.col.comentario') }}</th>
              <th scope="col" role="columnheader">{{ $t('admin.col.fecha') }}</th>
              <th scope="col" role="columnheader"><span class="sr-only">{{ $t('admin.acciones') }}</span></th>
            </tr>
          </thead>
          <TransitionGroup tag="tbody" role="rowgroup" :css="false" @leave="salirFila">
            <tr role="row" v-for="c in comentariosFiltrados" :key="c.id_comment" :data-clave="c.id_comment">
              <td role="cell" class="ad-cell-user">
                <span class="ad-user">
                  <span class="ad-avatar" aria-hidden="true">
                    {{ c.username?.charAt(0)?.toUpperCase() }}{{ c.user_last_name?.charAt(0)?.toUpperCase() }}
                  </span>
                  <span class="ad-who">
                    <span class="ad-who__name">{{ c.username }} {{ c.user_last_name }}</span>
                    <span class="ad-who__handle">@{{ c.nickname }}</span>
                  </span>
                </span>
              </td>
              <td role="cell" class="ad-cell-game">
                <router-link :to="'/game/' + c.id_game_api" class="ad-game" target="_blank">
                  {{ $t('admin.juegoN', { id: c.id_game_api }) }}
                  <i aria-hidden="true" class="pi pi-external-link"></i>
                  <span class="sr-only">{{ $t('admin.nuevaPestana') }}</span>
                </router-link>
              </td>
              <td role="cell" class="ad-cell-text">
                <span v-if="c.rating" class="ad-rating" :aria-label="$t('admin.nota', { n: c.rating })">
                  <i aria-hidden="true" class="pi pi-star-fill"></i>{{ c.rating }}
                </span>
                <span class="ad-excerpt">{{ c.description }}</span>
              </td>
              <td role="cell" class="ad-cell-date">{{ formatearFecha(c.date_of_comment) }}</td>
              <td role="cell" class="ad-cell-actions">
                <button type="button" class="ad-icon-btn ad-icon-btn--danger" @click="eliminarComentario(c)"
                  :aria-label="$t('admin.borrarComentarioDe', { nombre: c.username })">
                  <i aria-hidden="true" class="pi pi-trash"></i>
                </button>
              </td>
            </tr>
          </TransitionGroup>
        </table>
      </div>

      <div v-else class="ad-empty">
        <p>{{ filtro ? $t('admin.sinCoincidenciasComentarios', { filtro }) : $t('admin.sinComentarios') }}</p>
      </div>
    </div>
  </div>
</template>

<script>
import jsAdminComments from "./script_AdminComments.js";
import Skeleton from "../Skeleton/Skeleton.vue";

export default {
  name: 'AdminComments',
  components: { Skeleton },
  mixins: [jsAdminComments]
};
</script>

<style scoped src="./style_admin.css"></style>
