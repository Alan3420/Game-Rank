<template>
  <a href="#contenido" class="skip-link">Skip to content</a>

  <header class="sh-top cw-scope">
    <div class="sh-top__row">
      <router-link to="/" class="sh-mark" aria-label="Game Rank home"><BrandMark class="sh-mark__symbol" /><span>Game Rank</span></router-link>

      <nav v-if="estadoAutenticacion.usuario" class="sh-nav" aria-label="Main">
        <router-link to="/content/overview" class="sh-nav__link">Catalog</router-link>
        <router-link to="/tendencias" class="sh-nav__link">Trends</router-link>
        <router-link to="/compare" class="sh-nav__link">Compare</router-link>
        <router-link to="/guess" class="sh-nav__link sh-nav__link--puzzle">Puzzle</router-link>
      </nav>

      <!-- en movil el buscador se pliega tras un boton para que la cabecera
           ocupe una sola fila -->
      <form v-if="estadoAutenticacion.usuario" id="sh-search" class="sh-search" :class="{ 'is-open': buscadorAbierto }"
        role="search" @submit.prevent="enviarBusquedaCabecera">
        <i aria-hidden="true" class="pi pi-search sh-search__icon"></i>
        <input ref="buscadorInput" type="search" name="q" autocomplete="off" aria-label="Search games" v-model="headerSearch"
          placeholder="Search the catalog" class="sh-search__input" @keydown.esc.stop="cerrarBuscador(true)" />
      </form>

      <div class="sh-tools">
        <button v-if="estadoAutenticacion.usuario" ref="buscadorBtn" type="button" class="sh-icon-btn sh-search-toggle"
          :aria-expanded="buscadorAbierto" aria-controls="sh-search" @click="alternarBuscador"
          :aria-label="buscadorAbierto ? 'Close search' : 'Search games'">
          <i aria-hidden="true" class="pi" :class="buscadorAbierto ? 'pi-times' : 'pi-search'"></i>
        </button>

        <button type="button" class="sh-icon-btn sh-theme" :class="{ 'sh-theme--guest': !estadoAutenticacion.usuario }" @click="cambiarTema"
          :aria-label="tema === 'dark' ? 'Switch to the day gallery (light theme)' : 'Switch to the night gallery (dark theme)'"
          :title="tema === 'dark' ? 'Day gallery' : 'Night gallery'">
          <Transition name="sh-astro" mode="out-in">
            <i :key="tema" aria-hidden="true" class="pi" :class="tema === 'dark' ? 'pi-sun' : 'pi-moon'"></i>
          </Transition>
        </button>

        <template v-if="estadoAutenticacion.cargando">
          <Skeleton width="40px" height="40px" radius="999px" />
        </template>

        <div v-else-if="estadoAutenticacion.usuario" class="sh-user" ref="userMenuRef">
          <button type="button" ref="userMenuBtn" @click="menuAbierto = !menuAbierto" class="sh-user__btn"
            :class="{ 'is-active': menuAbierto }" aria-haspopup="menu" :aria-expanded="menuAbierto"
            aria-controls="sh-user-menu" :aria-label="estadoAutenticacion.usuario.name + ', account menu'">
            <span class="sh-avatar" aria-hidden="true">{{ estadoAutenticacion.usuario.name?.charAt(0)?.toUpperCase() }}</span>
          </button>

          <Transition name="sh-pop">
            <div v-if="menuAbierto" id="sh-user-menu" class="sh-menu">
              <div class="sh-menu__head">
                <span class="sh-menu__name">{{ estadoAutenticacion.usuario.name }} {{ estadoAutenticacion.usuario.last_name }}</span>
                <span class="sh-menu__mail">{{ estadoAutenticacion.usuario.email }}</span>
              </div>

              <div class="sh-menu__group">
                <router-link to="/user/profile" class="sh-menu__item" @click="menuAbierto = false">
                  <i aria-hidden="true" class="pi pi-images"></i>Your gallery
                </router-link>
                <!-- en pantallas estrechas el reto vive aqui: cuatro enlaces no caben en una fila -->
                <router-link to="/guess" class="sh-menu__item sh-menu__item--puzzle" @click="menuAbierto = false">
                  <i aria-hidden="true" class="pi pi-th-large"></i>Daily puzzle
                </router-link>
                <!-- en movil el cambio de tema vive aqui, no en la cabecera -->
                <button type="button" class="sh-menu__item sh-menu__item--theme" @click="cambiarTema">
                  <Transition name="sh-astro" mode="out-in">
                    <i :key="tema" aria-hidden="true" class="pi" :class="tema === 'dark' ? 'pi-sun' : 'pi-moon'"></i>
                  </Transition>
                  {{ tema === 'dark' ? 'Day gallery' : 'Night gallery' }}
                </button>
              </div>

              <div v-if="esAdministrador" class="sh-menu__group">
                <p class="sh-menu__label">Administration</p>
                <router-link to="/admin/users" class="sh-menu__item" @click="menuAbierto = false">
                  <i aria-hidden="true" class="pi pi-users"></i>Manage users
                </router-link>
                <button type="button" class="sh-menu__item" @click="irAModeracion">
                  <i aria-hidden="true" class="pi pi-comments"></i>Moderate comments
                </button>
              </div>

              <div class="sh-menu__group">
                <button type="button" class="sh-menu__item" @click="manejarCierreSesion">
                  <i aria-hidden="true" class="pi pi-sign-out"></i>Sign out
                </button>
                <button type="button" class="sh-menu__item sh-menu__item--danger" @click="abrirConfirmEliminar">
                  <i aria-hidden="true" class="pi pi-trash"></i>Delete account
                </button>
              </div>
            </div>
          </Transition>
        </div>

        <template v-else>
          <router-link to="/login" class="sh-link">Sign in</router-link>
          <router-link to="/register" class="sh-btn">Open your gallery</router-link>
        </template>
      </div>
    </div>
  </header>

  <main id="contenido" class="main-content" tabindex="-1">
    <RouterView />
  </main>

  <NotificationToast />
  <PantallaCarga />
  <RegistroCompletado />
  <ConfirmDialog />

  <Transition name="modal-fade">
    <div v-if="confirmEliminarAbierto" class="confirm-overlay cw-scope" @click.self="cerrarConfirmEliminar">
      <div class="confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="delete-account-title"
        aria-describedby="delete-account-desc">
        <h2 id="delete-account-title">Delete your account?</h2>
        <p id="delete-account-desc">This is <strong>permanent</strong>. Your comments, ratings and favorites are deleted
          with it, and the account can't be recovered.</p>

        <div class="confirm-input-group">
          <label for="confirm-delete">Type <strong>DELETE</strong> to confirm</label>
          <input id="confirm-delete" ref="confirmInput" name="confirm_delete" type="text" autocomplete="off"
            spellcheck="false" v-model="confirmTexto" class="confirm-input" placeholder="DELETE"
            :disabled="eliminandoCuenta" @keydown.enter="confirmarEliminarCuenta" />
        </div>

        <div class="confirm-actions">
          <button type="button" class="confirm-btn confirm-btn-cancel" @click="cerrarConfirmEliminar" :disabled="eliminandoCuenta">
            Keep my account
          </button>
          <button type="button" class="confirm-btn confirm-btn-delete" @click="confirmarEliminarCuenta"
            :disabled="confirmTexto !== 'DELETE' || eliminandoCuenta">
            <i aria-hidden="true" v-if="eliminandoCuenta" class="pi pi-spin pi-spinner"></i>
            {{ eliminandoCuenta ? 'Deleting…' : 'Delete account' }}
          </button>
        </div>
      </div>
    </div>
  </Transition>

  <footer class="sh-foot cw-scope">
    <div class="sh-foot__row">
      <div class="sh-foot__brand">
        <span class="sh-mark sh-mark--foot"><BrandMark class="sh-mark__symbol" /><span>Game Rank</span></span>
        <p>Discover, rate and keep the games you play.</p>
      </div>

      <nav class="sh-foot__col" aria-label="Explore">
        <span class="sh-foot__title">Explore</span>
        <RouterLink to="/" class="sh-foot__link">Home</RouterLink>
        <RouterLink v-if="estadoAutenticacion.usuario" to="/content/overview" class="sh-foot__link">Catalog</RouterLink>
        <RouterLink v-if="estadoAutenticacion.usuario" to="/tendencias" class="sh-foot__link">Trends</RouterLink>
        <RouterLink v-if="estadoAutenticacion.usuario" to="/compare" class="sh-foot__link">Compare</RouterLink>
        <RouterLink v-if="estadoAutenticacion.usuario" to="/guess" class="sh-foot__link">Daily puzzle</RouterLink>
        <RouterLink v-if="estadoAutenticacion.usuario" to="/user/profile" class="sh-foot__link">Your gallery</RouterLink>
        <RouterLink v-if="esAdministrador" to="/admin/users" class="sh-foot__link">Manage users</RouterLink>
      </nav>

      <nav class="sh-foot__col" aria-label="Legal">
        <span class="sh-foot__title">Legal</span>
        <RouterLink to="/terminos" class="sh-foot__link">Terms and conditions</RouterLink>
        <RouterLink to="/privacidad" class="sh-foot__link">Privacy policy</RouterLink>
      </nav>

      <div class="sh-foot__col">
        <span class="sh-foot__title">Credits</span>
        <span class="sh-foot__text">Game data and media by
          <a href="https://rawg.io" target="_blank" rel="noopener" class="sh-foot__link sh-foot__link--inline">RAWG</a></span>
        <span class="sh-foot__text">Made by
          <a href="https://github.com/Alan3420" target="_blank" rel="noopener" class="sh-foot__link sh-foot__link--inline">Alan Novas Mateo</a></span>
      </div>
    </div>
    <p class="sh-foot__legal">&copy; 2026 Game Rank</p>
  </footer>
</template>

<script>
import jsApp from "./script_app.js";
import NotificationToast from '../components/Notifications/NotificationToast.vue';
import Skeleton from '../components/Skeleton/Skeleton.vue';
import ConfirmDialog from '../components/Confirm/ConfirmDialog.vue';
import BrandMark from '../components/Brand/BrandMark.vue';
import PantallaCarga from '../components/Carga/PantallaCarga.vue';
import RegistroCompletado from '../components/LoginRegister/RegistroCompletado.vue';

export default {
  name: 'App',
  components: { NotificationToast, Skeleton, ConfirmDialog, BrandMark, PantallaCarga, RegistroCompletado },
  mixins: [jsApp]
};
</script>

<style scoped src="./style_app.css"></style>