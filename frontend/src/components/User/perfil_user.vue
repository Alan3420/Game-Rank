<template>
  <div class="profile card-world" :class="{ 'pf-llega': llega }">

    <!-- Cargando la sesion -->
    <div v-if="estadoAutenticacion.cargando" class="pf-shell pf-loading" aria-busy="true">
      <Skeleton width="min(420px, 80%)" height="4rem" radius="2px" />
      <Skeleton width="min(560px, 90%)" height="1.2rem" radius="2px" />
    </div>

    <div v-else-if="estadoAutenticacion.usuario" class="pf-shell">

      <!-- ── ENTRADA: nombre del dueño y texto de sala ── -->
      <header class="pf-head">
        <div class="pf-head__id">
          <h1 class="pf-name">{{ nombreCompleto }}</h1>
          <p class="pf-handle">
            <span v-if="estadoAutenticacion.usuario.nickname">@{{ estadoAutenticacion.usuario.nickname }}</span>
            <span>{{ esAdministrador ? $t('perfil.admin') : $t('perfil.jugador') }}</span>
          </p>
        </div>
        <router-link v-if="estadoAutenticacion.usuario.nickname && estadoAutenticacion.usuario.gallery_public"
          :to="'/u/' + estadoAutenticacion.usuario.nickname" class="pf-btn pf-btn--line">
          <i aria-hidden="true" class="pi pi-eye"></i>
          {{ $t('perfil.paginaPublica') }}
        </router-link>
        <button id="pf-settings-btn" type="button" class="pf-btn pf-btn--line" aria-haspopup="dialog"
          :aria-expanded="panelCuenta" aria-controls="pf-panel" @click="abrirPanelCuenta">
          <i aria-hidden="true" class="pi pi-cog"></i>
          {{ $t('perfil.ajustes') }}
        </button>
      </header>

      <!-- resumen en prosa, como el texto de pared de una sala -->
      <p v-if="favoritosLoading" class="pf-wall-text"><Skeleton width="min(640px, 100%)" height="1.4rem" radius="2px" /></p>
      <p v-else-if="favoritos.length" class="pf-wall-text">
        <strong>{{ $n(favoritos.length) }}</strong> {{ $t('perfil.cuelgan', { n: favoritos.length }) }}<template v-if="resumenSalas">: {{ resumenSalas }}</template>.
        <template v-if="!resenasLoading && misResenas.length">
          {{ $t('perfil.escrito') }} <strong>{{ $n(misResenas.length) }}</strong> {{ $t('perfil.resenasN', { n: misResenas.length }) }}<template v-if="mediaResenas">{{ $t('perfil.mediaAntes') }} <strong>{{ mediaResenas }}</strong> {{ $t('perfil.mediaDespues') }}</template>.
        </template>
      </p>

      <!-- ── NO SE HA PODIDO CARGAR ── -->
      <section v-if="!favoritosLoading && favoritosFallo && favoritos.length === 0" class="pf-fallo" aria-labelledby="pf-fallo-title">
        <h2 id="pf-fallo-title" class="pf-empty__title">{{ $t('perfil.fallo.titulo') }}</h2>
        <p>{{ $t('perfil.fallo.texto') }}</p>
        <button type="button" class="pf-btn pf-btn--solid" @click="reintentarGaleria">{{ $t('perfil.fallo.reintentar') }}</button>
      </section>

      <!-- ── GALERIA VACIA ── -->
      <section v-else-if="!favoritosLoading && favoritos.length === 0" class="pf-empty" aria-labelledby="pf-empty-title">
        <div class="pf-empty__frame" aria-hidden="true"><span class="pf-empty__light"></span></div>
        <div class="pf-empty__text">
          <h2 id="pf-empty-title" class="pf-empty__title">{{ $t('perfil.vacia.titulo') }}</h2>
          <p>{{ $t('perfil.vacia.texto') }}</p>
          <router-link to="/content/overview" class="pf-btn pf-btn--solid">{{ $t('perfil.vacia.boton') }}</router-link>
        </div>
      </section>

      <template v-else>
        <!-- indice de salas: salta a cada una -->
        <nav class="pf-rooms-nav" :aria-label="$t('perfil.salasNav')" data-barra-fija>
          <a v-for="sala in salas" :key="sala.clave" :href="'#pf-room-' + sala.clave" :data-sala="sala.clave" class="pf-rooms-nav__link cw-frame"
            :class="sala.estado ? 'cw-frame--' + sala.estado : ''" @click.prevent="irASala(sala.clave)">
            <StatusIcon v-if="sala.estado" :status="sala.estado" />
            {{ sala.titulo }}
            <span class="pf-rooms-nav__n" :data-cuenta="sala.clave">{{ favoritosLoading ? '–' : sala.juegos.length }}</span>
          </a>
        </nav>

        <!-- ── SALAS ── -->
        <section v-for="sala in salas" :id="'pf-room-' + sala.clave" :key="sala.clave" class="pf-room cw-frame"
          :class="sala.estado ? 'cw-frame--' + sala.estado : ''" :aria-labelledby="'pf-room-title-' + sala.clave" tabindex="-1">
          <header class="pf-room__head">
            <h2 :id="'pf-room-title-' + sala.clave" class="pf-room__title">
              {{ sala.titulo }}
              <span class="pf-room__n" :data-cuenta="sala.clave">{{ favoritosLoading ? '' : sala.juegos.length }}</span>
            </h2>
            <p class="pf-room__desc">{{ sala.descripcion }}</p>
          </header>

          <div class="pf-room__body">
          <ul v-if="favoritosLoading" class="pf-wall" aria-hidden="true">
            <li v-for="n in 3" :key="n" class="pf-skel">
              <Skeleton class="pf-skel__art" radius="0" />
              <Skeleton width="70%" height="1.1rem" radius="2px" />
            </li>
          </ul>

          <p v-else-if="sala.juegos.length === 0" class="pf-room__empty">
            <span class="pf-room__slot" aria-hidden="true"></span>
            {{ sala.vacia }}
          </p>

          <TransitionGroup v-else tag="ul" name="pf-piece" class="pf-wall" @before-leave="soltarHueco">
            <li v-for="juego in sala.juegos" :key="juego.id" :data-pieza="juego.id">
              <MiniCard
                :game="juego"
                :status="juego.status || null"
                favorite
                show-favorite
                :can-change-status="juegoYaSalio(juego)"
                :show-status-label="false"
                @toggle-favorite="quitarFavorito"
                @update:status="manejarActualizacionEstado"
              />
            </li>
          </TransitionGroup>
          </div>
        </section>
      </template>

      <!-- ── LIBRO DE VISITAS: reseñas propias ── -->
      <section class="pf-reviews-block" aria-labelledby="pf-rev-title">
        <header class="pf-room__head">
          <h2 id="pf-rev-title" class="pf-room__title">
            {{ $t('perfil.resenas.titulo') }}
            <span class="pf-room__n">{{ resenasLoading ? '' : misResenas.length }}</span>
          </h2>
        </header>

        <div class="pf-room__body">
        <div v-if="resenasLoading" class="pf-reviews" aria-busy="true">
          <Skeleton v-for="n in 2" :key="n" width="100%" height="96px" radius="2px" />
        </div>
        <p v-else-if="misResenas.length === 0" class="pf-room__empty">
          <span class="pf-room__slot pf-room__slot--line" aria-hidden="true"></span>
          {{ $t('perfil.resenas.ninguna') }}
        </p>
        <TransitionGroup v-else tag="ul" name="pf-resena" class="pf-reviews">
          <li v-for="(r, i) in resenasVisibles" :key="r.id_comment" class="pf-review" :style="{ '--i': i - 4 }">
            <div class="pf-review__head">
              <router-link :to="'/game/' + r.id_game_api" class="pf-review__game">
                {{ nombrePorJuego[r.id_game_api] || $t('perfil.resenas.juegoN', { id: r.id_game_api }) }}
              </router-link>
              <span v-if="r.rating" class="pf-review__rating">
                <span class="pf-review__stars" aria-hidden="true">
                  <i v-for="n in 5" :key="n" class="pi" :class="n <= r.rating ? 'pi-star-fill' : 'pi-star'"></i>
                </span>
                <span class="sr-only">{{ $t('perfil.resenas.nota', { n: r.rating }) }}</span>
              </span>
            </div>
            <p class="pf-review__body">{{ r.description }}</p>
            <span class="pf-review__date">{{ formatearFecha(r.date_of_update || r.date_of_comment) }}</span>
          </li>
        </TransitionGroup>
        <button v-if="!resenasLoading && misResenas.length > 4" type="button" class="pf-text-btn"
          :aria-expanded="verTodasResenas" @click="verTodasResenas = !verTodasResenas">
          {{ verTodasResenas ? $t('perfil.resenas.menos') : $t('perfil.resenas.todas', { n: $n(misResenas.length) }) }}
        </button>
        </div>
      </section>

      <!-- ── PANEL DE CUENTA (datos, editar y contraseña en el mismo panel) ── -->
      <Teleport to="body">
        <Transition name="pf-drawer">
          <div v-if="panelCuenta" ref="capaPanel" class="pf-drawer-overlay cw-scope" @click.self="cerrarPanelCuenta" @keydown.esc="cerrarPanelCuenta">
            <aside id="pf-panel" ref="cajon" class="pf-drawer" role="dialog" aria-modal="true" aria-labelledby="pf-panel-title">
              <div class="pf-drawer__head">
                <button v-if="vistaPanel !== 'info'" type="button" class="pf-icon-btn" :aria-label="$t('perfil.panel.volver')"
                  :disabled="panelOcupado" @click="volverAInfo">
                  <i aria-hidden="true" class="pi pi-arrow-left"></i>
                </button>
                <h2 id="pf-panel-title" class="pf-drawer__title" tabindex="-1">{{ tituloPanel }}</h2>
                <button id="pf-panel-close" type="button" class="pf-icon-btn" :aria-label="$t('perfil.panel.cerrar')" @click="cerrarPanelCuenta">
                  <i aria-hidden="true" class="pi pi-times"></i>
                </button>
              </div>

              <!-- cada vista entra desde el lado hacia el que se avanza y la anterior
                   se va por el otro; comparten celda mientras cambian -->
              <div class="pf-vistas">
              <Transition :name="'pf-vista-' + sentidoPanel" @before-leave="apagarVista">
              <div v-if="vistaPanel === 'info'" key="info" class="pf-vista">
                <dl class="pf-info">
                  <div><dt>{{ $t('perfil.panel.nombre') }}</dt><dd>{{ estadoAutenticacion.usuario.name }}</dd></div>
                  <div><dt>{{ $t('perfil.panel.apellidos') }}</dt><dd>{{ estadoAutenticacion.usuario.last_name }}</dd></div>
                  <div><dt>{{ $t('perfil.panel.apodo') }}</dt><dd>{{ estadoAutenticacion.usuario.nickname ? '@' + estadoAutenticacion.usuario.nickname : '—' }}</dd></div>
                  <div><dt>{{ $t('perfil.panel.correo') }}</dt><dd class="pf-info__email">{{ estadoAutenticacion.usuario.email || $t('perfil.panel.sinDato') }}</dd></div>
                </dl>

                <div class="pf-drawer__actions">
                  <button id="pf-edit-btn" type="button" class="pf-btn pf-btn--solid" @click="abrirEdicion">
                    <i aria-hidden="true" class="pi pi-pencil"></i>
                    {{ $t('perfil.panel.editar') }}
                  </button>
                  <button v-if="estadoAutenticacion.usuario.has_password !== false" id="pf-pwd-btn" type="button" class="pf-btn pf-btn--line" @click="abrirCambioContrasena">
                    <i aria-hidden="true" class="pi pi-lock"></i>
                    {{ $t('perfil.panel.clave') }}
                  </button>
                </div>

                <div class="pf-drawer__group">
                  <label class="pf-switch">
                    <span class="pf-switch__text">{{ $t('perfil.panel.galeriaPublica') }}</span>
                    <input type="checkbox" role="switch" class="pf-switch__input" aria-describedby="pf-visibility-hint"
                      :checked="estadoAutenticacion.usuario.gallery_public" :disabled="guardandoVisibilidad"
                      @change="alternarVisibilidad" />
                    <span class="pf-switch__track" aria-hidden="true"></span>
                  </label>
                  <p id="pf-visibility-hint" class="form-hint pf-visibility__hint">
                    <template v-if="!estadoAutenticacion.usuario.gallery_public">{{ $t('perfil.panel.soloTu') }}</template>
                    <template v-else-if="!estadoAutenticacion.usuario.nickname">{{ $t('perfil.panel.eligeApodo') }}</template>
                    <template v-else>
                      {{ $t('perfil.panel.publicaAntes') }}
                      <router-link :to="'/u/' + estadoAutenticacion.usuario.nickname">/u/{{ estadoAutenticacion.usuario.nickname }}</router-link>.
                      {{ $t('perfil.panel.publicaDespues') }}
                    </template>
                  </p>
                </div>

                <div class="pf-drawer__group">
                  <SelectorIdioma forma="ajustes" />
                </div>

                <div v-if="esAdministrador" class="pf-drawer__group">
                  <h3 class="pf-drawer__sub">{{ $t('perfil.panel.administracion') }}</h3>
                  <button type="button" class="pf-link-row" @click="irAPanelAdmin">
                    <i aria-hidden="true" class="pi pi-users"></i> {{ $t('perfil.panel.usuarios') }}
                  </button>
                  <button type="button" class="pf-link-row" @click="irAModeracion">
                    <i aria-hidden="true" class="pi pi-comments"></i> {{ $t('perfil.panel.moderar') }}
                  </button>
                </div>

                <div class="pf-drawer__group">
                  <router-link to="/terminos" class="pf-link-row" @click="panelCuenta = false">
                    <i aria-hidden="true" class="pi pi-file"></i> {{ $t('perfil.panel.terminos') }}
                  </router-link>
                  <router-link to="/privacidad" class="pf-link-row" @click="panelCuenta = false">
                    <i aria-hidden="true" class="pi pi-shield"></i> {{ $t('perfil.panel.privacidad') }}
                  </router-link>
                </div>

                <div class="pf-drawer__group">
                  <button id="pf-delete-btn" type="button" class="pf-link-row pf-link-row--danger" @click="abrirEliminarCuenta">
                    <i aria-hidden="true" class="pi pi-trash"></i> {{ $t('perfil.panel.borrar') }}
                  </button>
                </div>
              </div>

              <!-- Editar perfil -->
              <form v-else-if="vistaPanel === 'editar'" key="editar" class="pf-form" novalidate @submit.prevent="guardarCambiosPerfil" @keydown.enter="siguienteCampo">
                <div class="form-group">
                  <label for="perfil-name" class="form-label">{{ $t('perfil.panel.nombre') }}</label>
                  <input id="perfil-name" enterkeyhint="next" name="name" autocomplete="given-name" v-model="formularioEditar.name" type="text"
                    class="form-input" :placeholder="$t('perfil.editar.nombrePh')" maxlength="50" :disabled="guardandoEditar" />
                </div>
                <div class="form-group">
                  <label for="perfil-last-name" class="form-label">{{ $t('perfil.panel.apellidos') }}</label>
                  <input id="perfil-last-name" enterkeyhint="next" name="last_name" autocomplete="family-name" v-model="formularioEditar.last_name"
                    type="text" class="form-input" :placeholder="$t('perfil.editar.apellidosPh')" maxlength="50" :disabled="guardandoEditar" />
                </div>
                <div class="form-group">
                  <label for="perfil-nickname" class="form-label">{{ $t('perfil.panel.apodo') }}</label>
                  <div class="input-prefix-wrap">
                    <span class="input-at-prefix" aria-hidden="true">@</span>
                    <input id="perfil-nickname" enterkeyhint="next" autocapitalize="none" autocorrect="off" name="nickname" autocomplete="username" spellcheck="false"
                      v-model="formularioEditar.nickname" type="text" class="form-input form-input--with-prefix"
                      :placeholder="$t('perfil.editar.apodoPh')" maxlength="30" :disabled="guardandoEditar" aria-describedby="perfil-nickname-hint" />
                  </div>
                  <span id="perfil-nickname-hint" class="form-hint">{{ $t('perfil.editar.apodoAyuda') }}</span>
                </div>
                <div class="form-group">
                  <label for="perfil-email" class="form-label">{{ $t('perfil.panel.correo') }}</label>
                  <input id="perfil-email" enterkeyhint="done" name="email" autocomplete="email" spellcheck="false" type="email"
                    class="form-input" :value="estadoAutenticacion.usuario?.email || $t('perfil.panel.sinDato')" disabled
                    aria-describedby="perfil-email-hint" />
                  <span id="perfil-email-hint" class="form-hint">{{ $t('perfil.editar.correoAyuda') }}</span>
                </div>

                <div v-if="errorEditar" class="error-alert" role="alert">
                  <i aria-hidden="true" class="pi pi-exclamation-circle"></i>
                  {{ errorEditar }}
                </div>

                <div class="pf-form__footer">
                  <button type="button" class="pf-btn pf-btn--line" @click="volverAInfo" :disabled="guardandoEditar">{{ $t('perfil.editar.cancelar') }}</button>
                  <button type="submit" class="pf-btn pf-btn--solid" :disabled="guardandoEditar">
                    <i aria-hidden="true" :class="guardandoEditar ? 'pi pi-spin pi-spinner' : 'pi pi-check'"></i>
                    {{ guardandoEditar ? $t('perfil.editar.guardando') : $t('perfil.editar.guardar') }}
                  </button>
                </div>
              </form>

              <!-- Cambiar contraseña -->
              <form v-else-if="vistaPanel === 'contrasena'" key="contrasena" class="pf-form" novalidate @submit.prevent="guardarCambioContraseña" @keydown.enter="siguienteCampo">
                <div class="form-group">
                  <label for="pwd-actual" class="form-label">{{ $t('perfil.clave.actual') }}</label>
                  <input id="pwd-actual" enterkeyhint="next" name="current_password" autocomplete="current-password" :disabled="cambiandoContraseña"
                    v-model="formularioCambiarContraseña.actual" type="password" class="form-input" :placeholder="$t('perfil.clave.actualPh')" />
                </div>
                <div class="form-group">
                  <label for="pwd-nueva" class="form-label">{{ $t('perfil.clave.nueva') }}</label>
                  <input id="pwd-nueva" enterkeyhint="next" name="new_password" autocomplete="new-password" :disabled="cambiandoContraseña"
                    v-model="formularioCambiarContraseña.nueva" type="password" class="form-input" :placeholder="$t('perfil.clave.nuevaPh')" />
                </div>
                <div class="form-group">
                  <label for="pwd-confirmar" class="form-label">{{ $t('perfil.clave.confirmar') }}</label>
                  <input id="pwd-confirmar" enterkeyhint="go" name="confirm_password" autocomplete="new-password" :disabled="cambiandoContraseña"
                    v-model="formularioCambiarContraseña.confirmar" type="password" class="form-input" :placeholder="$t('perfil.clave.confirmarPh')" />
                </div>

                <div v-if="errorCambiarContraseña" class="error-alert" role="alert">
                  <i aria-hidden="true" class="pi pi-exclamation-circle"></i>
                  {{ errorCambiarContraseña }}
                </div>

                <div class="pf-form__footer">
                  <button type="button" class="pf-btn pf-btn--line" @click="volverAInfo" :disabled="cambiandoContraseña">{{ $t('perfil.editar.cancelar') }}</button>
                  <button type="submit" class="pf-btn pf-btn--solid" :disabled="cambiandoContraseña">
                    <i aria-hidden="true" :class="cambiandoContraseña ? 'pi pi-spin pi-spinner' : 'pi pi-check'"></i>
                    {{ cambiandoContraseña ? $t('perfil.clave.actualizando') : $t('perfil.panel.clave') }}
                  </button>
                </div>
              </form>

              <!-- Borrar la cuenta -->
              <form v-else key="eliminar" class="pf-form" novalidate @submit.prevent="eliminarCuenta">
                <p id="pf-delete-desc" class="pf-delete__text">{{ $t('perfil.borrar.antes') }}<strong>{{ $t('perfil.borrar.permanente') }}</strong>{{ $t('perfil.borrar.despues') }}</p>
                <div class="form-group">
                  <label for="pf-delete-confirm" class="form-label">{{ $t('perfil.borrar.escribe', { palabra: palabraBorrar }) }}</label>
                  <input id="pf-delete-confirm" name="confirm_delete" type="text" autocomplete="off" autocapitalize="characters"
                    spellcheck="false" v-model="textoEliminar" class="form-input" :placeholder="palabraBorrar"
                    :disabled="eliminandoCuenta" aria-describedby="pf-delete-desc" />
                </div>

                <div v-if="errorEliminar" class="error-alert" role="alert">
                  <i aria-hidden="true" class="pi pi-exclamation-circle"></i>
                  {{ errorEliminar }}
                </div>

                <div class="pf-form__footer">
                  <button type="button" class="pf-btn pf-btn--line" @click="volverAInfo" :disabled="eliminandoCuenta">{{ $t('perfil.borrar.conservar') }}</button>
                  <button type="submit" class="pf-btn pf-btn--danger" :disabled="textoEliminar !== palabraBorrar || eliminandoCuenta">
                    <i v-if="eliminandoCuenta" aria-hidden="true" class="pi pi-spin pi-spinner"></i>
                    {{ eliminandoCuenta ? $t('perfil.borrar.borrando') : $t('perfil.panel.borrar') }}
                  </button>
                </div>
              </form>
              </Transition>
              </div>
            </aside>
          </div>
        </Transition>
      </Teleport>
    </div>
  </div>
</template>

<script>
import jsPerfil from "./script_perfil.js";
import StatusIcon from "../CardWorld/StatusIcon.vue";
import Skeleton from "../Skeleton/Skeleton.vue";
import MiniCard from "../CardWorld/MiniCard.vue";
import SelectorIdioma from "../Idioma/SelectorIdioma.vue";

export default {
  name: 'perfil',
  components: { Skeleton, MiniCard, StatusIcon, SelectorIdioma },
  mixins: [jsPerfil]
};
</script>

<style scoped src="./style_perfil.css"></style>
