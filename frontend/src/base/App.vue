<template>
  <a href="#contenido" class="skip-link">{{ $t('cabecera.saltar') }}</a>

  <header class="sh-top cw-scope">
    <div class="sh-top__row">
      <router-link to="/" class="sh-mark" :aria-label="$t('cabecera.inicio')"><BrandMark class="sh-mark__symbol" /><span>Game Rank</span></router-link>

      <nav v-if="estadoAutenticacion.usuario" class="sh-nav" :aria-label="$t('cabecera.principal')">
        <router-link to="/content/overview" class="sh-nav__link">{{ $t('cabecera.catalogo') }}</router-link>
        <router-link to="/tendencias" class="sh-nav__link">{{ $t('cabecera.tendencias') }}</router-link>
        <router-link to="/compare" class="sh-nav__link">{{ $t('cabecera.comparar') }}</router-link>
        <router-link to="/guess" class="sh-nav__link sh-nav__link--puzzle">{{ $t('cabecera.reto') }}</router-link>
      </nav>

      <!-- en movil el buscador se pliega tras un boton para que la cabecera
           ocupe una sola fila, y al abrirlo baja desde ella sobre la pagina -->
      <form v-if="estadoAutenticacion.usuario" id="sh-search" class="sh-search"
        :class="{ 'is-open': buscadorAbierto, 'is-buscando': sug.buscando }"
        role="search" @submit.prevent="enviarBusquedaCabecera">
        <i aria-hidden="true" class="pi pi-search sh-search__icon"></i>
        <!-- combobox: escribir sugiere juegos; Intro sin elegir ninguno busca en el catalogo -->
        <input ref="buscadorInput" type="search" name="q" autocomplete="off" spellcheck="false" enterkeyhint="search" :aria-label="$t('cabecera.buscar')" v-model="headerSearch"
          :placeholder="$t('cabecera.buscarCatalogo')" class="sh-search__input"
          role="combobox" aria-autocomplete="list" aria-controls="sh-sugerencias" :aria-expanded="sugerenciasAbiertas"
          :aria-activedescendant="sugerenciasAbiertas && sug.activo >= 0 ? 'sh-sugerencias-' + sug.activo : null"
          @beforeinput="quietoAlEscribir" @input="pedirSugerencias" @focus="sugerenciasDesplegadas = true" @blur="sugerenciasDesplegadas = false"
          @keydown.down.prevent="moverSugerencia(1)" @keydown.up.prevent="moverSugerencia(-1)"
          @keydown.enter="introBuscador" @keydown.esc.stop="escapeBuscador" />
        <span class="sh-search__carga" aria-hidden="true"></span>
        <ListaSugerencias :visible="sugerenciasAbiertas" :variante="esMovil ? 'integrada' : 'flotante'" :min-ancho="440"
          id-lista="sh-sugerencias" :etiqueta="$t('cabecera.sugerencias')" :resultados="sug.resultados" :consulta="sug.consulta"
          :activo="sug.activo" :vacio="sug.vacio" :texto-vacio="$t('cabecera.ninguno', { q: sug.consulta })"
          :fallo="sug.fallo" :texto-fallo="$t('cabecera.fallo')"
          :pie="sug.resultados.length ? $t('cabecera.verTodos', { q: headerSearch.trim() }) : ''"
          @elegir="irAJuego" @activar="sug.activo = $event" @pie="enviarBusquedaCabecera" />
        <p class="sr-only" role="status">{{ sug.fallo ? $t('cabecera.fallo') : '' }}</p>
      </form>

      <div class="sh-tools">
        <button v-if="estadoAutenticacion.usuario" ref="buscadorBtn" type="button" class="sh-icon-btn sh-search-toggle"
          :aria-expanded="buscadorAbierto" aria-controls="sh-search" @click="alternarBuscador"
          :aria-label="buscadorAbierto ? $t('cabecera.cerrarBusqueda') : $t('cabecera.buscar')">
          <i aria-hidden="true" class="pi pi-search" :class="{ 'is-fuera': buscadorAbierto }"></i>
          <i aria-hidden="true" class="pi pi-times" :class="{ 'is-fuera': !buscadorAbierto }"></i>
        </button>

        <button type="button" class="sh-icon-btn sh-theme" :class="{ 'sh-theme--guest': !estadoAutenticacion.usuario }" @click="cambiarTema"
          :aria-label="tema === 'dark' ? $t('cabecera.aDia') : $t('cabecera.aNoche')"
          :title="tema === 'dark' ? $t('cabecera.galeriaDia') : $t('cabecera.galeriaNoche')">
          <Transition name="sh-astro" mode="out-in">
            <i :key="tema" aria-hidden="true" class="pi" :class="tema === 'dark' ? 'pi-sun' : 'pi-moon'"></i>
          </Transition>
        </button>

        <SelectorIdioma forma="boton" class="sh-icon-btn sh-idioma" :class="{ 'sh-idioma--guest': !estadoAutenticacion.usuario }" />

        <template v-if="estadoAutenticacion.cargando">
          <Skeleton width="40px" height="40px" radius="999px" />
        </template>

        <div v-else-if="estadoAutenticacion.usuario" class="sh-user" ref="userMenuRef">
          <button type="button" ref="userMenuBtn" @click="menuAbierto = !menuAbierto" class="sh-user__btn"
            :class="{ 'is-active': menuAbierto }" aria-haspopup="menu" :aria-expanded="menuAbierto"
            aria-controls="sh-user-menu" :aria-label="$t('cabecera.menuCuenta', { nombre: estadoAutenticacion.usuario.name })">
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
                  <i aria-hidden="true" class="pi pi-images"></i>{{ $t('cabecera.tuGaleria') }}
                </router-link>
                <!-- en pantallas estrechas el reto vive aqui: cuatro enlaces no caben en una fila -->
                <router-link to="/guess" class="sh-menu__item sh-menu__item--puzzle" @click="menuAbierto = false">
                  <i aria-hidden="true" class="pi pi-th-large"></i>{{ $t('cabecera.retoDiario') }}
                </router-link>
                <!-- en movil el cambio de tema vive aqui, no en la cabecera -->
                <button type="button" class="sh-menu__item sh-menu__item--theme" @click="cambiarTema">
                  <Transition name="sh-astro" mode="out-in">
                    <i :key="tema" aria-hidden="true" class="pi" :class="tema === 'dark' ? 'pi-sun' : 'pi-moon'"></i>
                  </Transition>
                  {{ tema === 'dark' ? $t('cabecera.galeriaDia') : $t('cabecera.galeriaNoche') }}
                </button>
                <!-- y el idioma tambien -->
                <SelectorIdioma forma="menu" class="sh-menu__item sh-menu__item--idioma" />
              </div>

              <div v-if="esAdministrador" class="sh-menu__group">
                <p class="sh-menu__label">{{ $t('cabecera.administracion') }}</p>
                <router-link to="/admin/users" class="sh-menu__item" @click="menuAbierto = false">
                  <i aria-hidden="true" class="pi pi-users"></i>{{ $t('cabecera.usuarios') }}
                </router-link>
                <button type="button" class="sh-menu__item" @click="irAModeracion">
                  <i aria-hidden="true" class="pi pi-comments"></i>{{ $t('cabecera.moderar') }}
                </button>
              </div>

              <div class="sh-menu__group">
                <button type="button" class="sh-menu__item" @click="manejarCierreSesion">
                  <i aria-hidden="true" class="pi pi-sign-out"></i>{{ $t('cabecera.salir') }}
                </button>
              </div>
            </div>
          </Transition>
        </div>

        <template v-else>
          <router-link :to="enlaceAcceso" class="sh-link">{{ $t('cabecera.entrar') }}</router-link>
          <router-link to="/register" class="sh-btn">{{ $t('cabecera.abrirGaleria') }}</router-link>
        </template>
      </div>
    </div>
  </header>

  <main id="contenido" class="main-content" tabindex="-1">
    <RouterView />
  </main>

  <NotificationToast />
  <PantallaCarga />
  <Despedida />
  <RegistroCompletado />
  <ConfirmDialog />

  <footer class="sh-foot cw-scope">
    <div class="sh-foot__row">
      <div class="sh-foot__brand">
        <span class="sh-mark sh-mark--foot"><BrandMark class="sh-mark__symbol" /><span>Game Rank</span></span>
        <p>{{ $t('pie.lema') }}</p>
      </div>

      <nav class="sh-foot__col" :aria-label="$t('pie.explorar')">
        <span class="sh-foot__title">{{ $t('pie.explorar') }}</span>
        <RouterLink to="/" class="sh-foot__link">{{ $t('pie.inicio') }}</RouterLink>
        <RouterLink v-if="estadoAutenticacion.usuario" to="/content/overview" class="sh-foot__link">{{ $t('cabecera.catalogo') }}</RouterLink>
        <RouterLink v-if="estadoAutenticacion.usuario" to="/tendencias" class="sh-foot__link">{{ $t('cabecera.tendencias') }}</RouterLink>
        <RouterLink v-if="estadoAutenticacion.usuario" to="/compare" class="sh-foot__link">{{ $t('cabecera.comparar') }}</RouterLink>
        <RouterLink v-if="estadoAutenticacion.usuario" to="/guess" class="sh-foot__link">{{ $t('cabecera.retoDiario') }}</RouterLink>
        <RouterLink v-if="estadoAutenticacion.usuario" to="/user/profile" class="sh-foot__link">{{ $t('cabecera.tuGaleria') }}</RouterLink>
        <RouterLink v-if="esAdministrador" to="/admin/users" class="sh-foot__link">{{ $t('cabecera.usuarios') }}</RouterLink>
      </nav>

      <nav class="sh-foot__col" :aria-label="$t('pie.legal')">
        <span class="sh-foot__title">{{ $t('pie.legal') }}</span>
        <RouterLink to="/terminos" class="sh-foot__link">{{ $t('pie.terminos') }}</RouterLink>
        <RouterLink to="/privacidad" class="sh-foot__link">{{ $t('pie.privacidad') }}</RouterLink>
      </nav>

      <div class="sh-foot__col">
        <span class="sh-foot__title">{{ $t('pie.creditos') }}</span>
        <span class="sh-foot__text">{{ $t('pie.datosDe') }}
          <a href="https://rawg.io" target="_blank" rel="noopener" class="sh-foot__link sh-foot__link--inline">RAWG</a></span>
        <span class="sh-foot__text">{{ $t('pie.hechoPor') }}
          <a href="https://github.com/Alan3420" target="_blank" rel="noopener" class="sh-foot__link sh-foot__link--inline">Alan Novas Mateo</a></span>
      </div>
    </div>
    <p class="sh-foot__legal">&copy; 2026 Game Rank</p>
  </footer>
</template>

<script>
import jsApp, { sugerenciasCabecera } from "./script_app.js";
import NotificationToast from '../components/Notifications/NotificationToast.vue';
import Skeleton from '../components/Skeleton/Skeleton.vue';
import ConfirmDialog from '../components/Confirm/ConfirmDialog.vue';
import BrandMark from '../components/Brand/BrandMark.vue';
import PantallaCarga from '../components/Carga/PantallaCarga.vue';
import Despedida from '../components/Carga/Despedida.vue';
import RegistroCompletado from '../components/LoginRegister/RegistroCompletado.vue';
import SelectorIdioma from '../components/Idioma/SelectorIdioma.vue';
import ListaSugerencias from '../components/Buscador/ListaSugerencias.vue';

export default {
  name: 'App',
  components: { NotificationToast, Skeleton, ConfirmDialog, BrandMark, PantallaCarga, Despedida, RegistroCompletado, SelectorIdioma, ListaSugerencias },
  mixins: [jsApp],
  setup: sugerenciasCabecera
};
</script>

<style scoped src="./style_app.css"></style>