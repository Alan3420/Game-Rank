<template>
  <div class="hm card-world">

    <!-- ══ LA SALA DE PROYECCION (invitado y jugador) ══
         Base estatica: trailer a pantalla completa y los otros dos debajo.
         .is-wall (proyeccion.js) la convierte en la pared de tres pantallas
         que el scroll va montando. -->
    <section ref="sala" class="hm-sala" data-sala="stage" aria-labelledby="hm-title">
      <!-- data-tema-vivo: al cambiar de tema se captura en vivo (ver cambiarTema) -->
      <div class="hm-sala__pin" data-sala="pin" data-tema-vivo="siempre">
        <div class="hm-sala__light" data-sala="light" aria-hidden="true"></div>

        <figure v-if="laterales[0]" class="hm-screen hm-screen--side hm-screen--left" data-sala="left">
          <div class="hm-screen__art">
            <video :src="fuenteVideo(laterales[0], false)" :poster="cartel(laterales[0])"
              muted loop playsinline preload="none" aria-hidden="true"></video>
          </div>
          <div class="hm-screen__frame" aria-hidden="true"></div>
          <figcaption class="hm-screen__label" data-sala="label">
            <router-link :to="'/game/' + laterales[0].id" class="hm-screen__name">{{ laterales[0].name }}</router-link>
            <span>{{ unirDatos(anioDe(laterales[0].release_date), laterales[0].metacritic ? 'Metacritic ' + laterales[0].metacritic : '') }}</span>
          </figcaption>
        </figure>

        <figure class="hm-screen hm-screen--main" data-sala="main">
          <div class="hm-screen__art">
            <video v-if="principal" :src="fuenteVideo(principal, true)" :poster="cartel(principal)"
              muted loop playsinline :preload="videoPausado ? 'none' : 'auto'" aria-hidden="true"></video>
            <Skeleton v-else-if="!trailersListos" class="hm-screen__skel" radius="0" />
          </div>
          <div class="hm-screen__frame" data-sala="frame" aria-hidden="true"></div>
          <figcaption v-if="principal" class="hm-screen__label hm-screen__label--main" :class="{ 'is-titled': esJugador }" data-sala="label">
            <router-link :to="'/game/' + principal.id" class="hm-screen__name">{{ principal.name }}</router-link>
            <span>{{ unirDatos(anioDe(principal.release_date), principal.metacritic ? 'Metacritic ' + principal.metacritic : '') }}</span>
          </figcaption>
        </figure>

        <figure v-if="laterales[1]" class="hm-screen hm-screen--side hm-screen--right" data-sala="right">
          <div class="hm-screen__art">
            <video :src="fuenteVideo(laterales[1], false)" :poster="cartel(laterales[1])"
              muted loop playsinline preload="none" aria-hidden="true"></video>
          </div>
          <div class="hm-screen__frame" aria-hidden="true"></div>
          <figcaption class="hm-screen__label" data-sala="label">
            <router-link :to="'/game/' + laterales[1].id" class="hm-screen__name">{{ laterales[1].name }}</router-link>
            <span>{{ unirDatos(anioDe(laterales[1].release_date), laterales[1].metacritic ? 'Metacritic ' + laterales[1].metacritic : '') }}</span>
          </figcaption>
        </figure>

        <div class="hm-sala__shade" data-sala="shade" aria-hidden="true"></div>

        <header class="hm-intro" data-sala="intro">
          <template v-if="!esJugador">
            <h1 id="hm-title" class="hm-intro__title">A gallery of your own for every game you play.</h1>
            <p class="hm-intro__lead">
              Hang what you're playing, what's next and what you've finished,
              and read what other players think before you start.
            </p>
            <div class="hm-intro__actions">
              <router-link to="/register" class="hm-btn hm-btn--light">Open your gallery</router-link>
              <router-link to="/login" class="hm-btn hm-btn--outline-light">Sign in</router-link>
            </div>
          </template>
          <template v-else>
            <div class="hm-intro__mine" :class="{ 'is-waiting': !trailersListos }">
              <template v-if="principal">
                <p class="hm-intro__eyebrow">On view</p>
                <h1 id="hm-title" class="hm-intro__title">{{ principal.name }}</h1>
                <p class="hm-intro__lead">
                  {{ unirDatos(anioDe(principal.release_date), principal.metacritic ? 'Metacritic ' + principal.metacritic : '') }}
                </p>
              </template>
              <h1 v-else id="hm-title" class="hm-intro__title">Your gallery</h1>
              <div class="hm-intro__actions">
                <router-link v-if="principal" :to="'/game/' + principal.id" class="hm-btn hm-btn--light">View the game</router-link>
                <router-link to="/user/profile" class="hm-btn"
                  :class="principal ? 'hm-btn--outline-light' : 'hm-btn--light'">Open your gallery</router-link>
              </div>
            </div>
          </template>
        </header>

        <div class="hm-sala__controls">
          <p class="hm-cue" data-sala="cue" aria-hidden="true">
            <span>Scroll</span>
            <i class="pi pi-arrow-down"></i>
          </p>
          <button v-if="principal" type="button" class="hm-play" @click="alternarVideos"
            :aria-label="videoPausado ? 'Play trailers' : 'Pause trailers'">
            <i aria-hidden="true" class="pi" :class="videoPausado ? 'pi-play' : 'pi-pause'"></i>
          </button>
        </div>
      </div>
    </section>

    <!-- ══ INVITADO ══ -->
    <template v-if="!esJugador">
      <section class="hm-shell hm-rooms" aria-labelledby="hm-rooms-title">
        <div class="hm-rooms__head" data-reveal>
          <h2 id="hm-rooms-title" class="hm-h2">Every game gets a room.</h2>
          <p class="hm-lead">
            Your gallery has four rooms, and a game moves between them as you play.
            Pick where {{ juegoDemo.name }} would hang.
          </p>
        </div>

        <div class="hm-rooms__body" data-reveal>
          <div class="hm-rooms__piece">
            <MiniCard :game="juegoDemo" :status="estadoDemo" />
          </div>
          <ul class="hm-rooms__list" aria-label="Pick a room">
            <li v-for="(key, i) in ORDEN_SALAS" :key="key">
              <button type="button" class="hm-room cw-frame" :class="'cw-frame--' + key"
                :aria-pressed="estadoDemo === key" @click="estadoDemo = key">
                <span class="hm-room__no" aria-hidden="true">{{ NUMERALES[i] }}</span>
                <span class="hm-room__name">{{ STATUS_META[key].label }}</span>
                <span class="hm-room__desc">{{ STATUS_META[key].desc }}</span>
              </button>
            </li>
          </ul>
        </div>
      </section>

      <section class="hm-shell hm-close" aria-labelledby="hm-close-title" data-reveal>
        <h2 id="hm-close-title" class="hm-h2">Your walls are waiting.</h2>
        <div class="hm-close__actions">
          <router-link to="/register" class="hm-btn hm-btn--solid">Open your gallery</router-link>
          <router-link to="/login" class="hm-btn hm-btn--line">Sign in</router-link>
        </div>
      </section>
    </template>

    <!-- ══ JUGADOR ══ -->
    <template v-else>

      <!-- lo que tiene colgado, primero lo que esta jugando -->
      <section v-if="enPared.length" class="hm-shell hm-section" aria-labelledby="hm-walls-title">
        <div class="hm-head">
          <h2 id="hm-walls-title" class="hm-h2">On your walls</h2>
          <router-link to="/user/profile" class="hm-link">
            Open your gallery
            <i aria-hidden="true" class="pi pi-arrow-right"></i>
          </router-link>
        </div>
        <ul class="hm-grid hm-grid--walls">
          <li v-for="juego in enPared" :key="juego.id">
            <MiniCard :game="juego" :status="juego.status || null" can-change-status
              @update:status="manejarActualizacionEstado" />
          </li>
        </ul>
      </section>

      <!-- descubrir: lo que aun no tiene -->
      <section class="hm-shell hm-section" aria-labelledby="hm-discover-title">
        <div class="hm-head">
          <div class="hm-head__text">
            <h2 id="hm-discover-title" class="hm-h2">Discover</h2>
            <p class="hm-muted">Games that aren't in your gallery yet.</p>
          </div>
          <div class="hm-tabs" role="tablist" aria-label="Discover list"
            @keydown="moverPestana($event, pestanasDescubrir.map(function (p) { return p.key; }), tabDescubrir, elegirDescubrir)">
            <button v-for="p in pestanasDescubrir" :key="p.key" :id="'hm-disc-' + p.key" type="button" role="tab"
              class="hm-tabs__btn" :aria-selected="tabDescubrir === p.key" :tabindex="tabDescubrir === p.key ? 0 : -1"
              aria-controls="hm-discover-panel" @click="elegirDescubrir(p.key)">{{ p.label }}</button>
          </div>
        </div>

        <div id="hm-discover-panel" role="tabpanel" :aria-labelledby="'hm-disc-' + tabDescubrir" :aria-busy="descubrirLoading">
          <ul v-if="descubrirLoading" class="hm-grid" aria-hidden="true">
            <li v-for="n in 10" :key="n" class="hm-grid__skel">
              <Skeleton class="hm-grid__skel-art" radius="2px" />
              <Skeleton width="80%" height="1.1rem" radius="2px" />
            </li>
          </ul>
          <div v-else-if="descubrir.length === 0" class="hm-empty">
            <p>Nothing new on this wall right now.</p>
            <router-link to="/content/overview" class="hm-btn hm-btn--line">Browse the catalog</router-link>
          </div>
          <ul v-else class="hm-grid">
            <li v-for="juego in descubrir" :key="juego.id">
              <MiniCard :game="juego" :status="estadoPorJuego[juego.id] || null" :favorite="esFavorito(juego.id)"
                show-favorite @toggle-favorite="alternarFavorito" />
              <!-- el motivo: el juego de su galeria al que se parece -->
              <p v-if="tabDescubrir === 'paraTi' && juego.reason && juego.reason.name" class="hm-why">
                Like <router-link :to="'/game/' + juego.reason.id">{{ juego.reason.name }}</router-link>
              </p>
            </li>
          </ul>
          <div class="hm-foot">
            <button v-if="tabDescubrir !== 'paraTi'" type="button" class="hm-btn hm-btn--line" :disabled="descubrirLoading" @click="masDescubrir">More picks</button>
            <router-link to="/content/overview" class="hm-link">
              Open the catalog
              <i aria-hidden="true" class="pi pi-arrow-right"></i>
            </router-link>
          </div>
        </div>
      </section>

      <!-- tres columnas: el año, el mes y lo que viene -->
      <div class="hm-shell hm-columns">
        <section class="hm-col" aria-labelledby="hm-best-title">
          <div class="hm-col__head">
            <h2 id="hm-best-title" class="hm-h3">Top rated of {{ anioActual }}</h2>
            <span class="hm-muted">Player ratings on RAWG</span>
          </div>
          <ol v-if="mejoresLoading" class="hm-rows" aria-hidden="true">
            <li v-for="n in 5" :key="n"><Skeleton width="100%" height="56px" radius="2px" /></li>
          </ol>
          <p v-else-if="mejoresAnio.length === 0" class="hm-muted">No rated releases this year yet.</p>
          <ol v-else class="hm-rows">
            <li v-for="(juego, i) in mejoresAnio" :key="juego.id">
              <router-link v-obra="juego" :to="'/game/' + juego.id" class="hm-row">
                <span class="hm-row__rank">{{ i + 1 }}</span>
                <span class="hm-row__thumb"><GameImage :src="juego.imge_url" variant="thumb" alt="" width="96" height="64" /></span>
                <span class="hm-row__text">
                  <span class="hm-row__name">{{ juego.name }}</span>
                  <span class="hm-row__meta">
                    <span v-if="estadoPorJuego[juego.id]" class="hm-row__owned cw-frame" :class="'cw-frame--' + estadoPorJuego[juego.id]">{{ STATUS_META[estadoPorJuego[juego.id]].label }}</span>
                    <span v-else-if="esFavorito(juego.id)">In your gallery</span>
                    <span v-else>{{ fechaLanzamiento(juego.release_date) }}</span>
                  </span>
                </span>
                <span class="hm-row__score">
                  <i aria-hidden="true" class="pi pi-star-fill"></i>{{ Number(juego.rating).toFixed(1) }}
                  <span class="sr-only">out of 5</span>
                </span>
              </router-link>
            </li>
          </ol>
        </section>

        <section class="hm-col" aria-labelledby="hm-new-title">
          <div class="hm-col__head">
            <h2 id="hm-new-title" class="hm-h3">New this month</h2>
            <span class="hm-muted">Most added on RAWG</span>
          </div>
          <ol v-if="novedadesLoading" class="hm-rows" aria-hidden="true">
            <li v-for="n in 5" :key="n"><Skeleton width="100%" height="56px" radius="2px" /></li>
          </ol>
          <p v-else-if="novedades.length === 0" class="hm-muted">No releases this month yet.</p>
          <ol v-else class="hm-rows">
            <li v-for="(juego, i) in novedades" :key="juego.id">
              <router-link v-obra="juego" :to="'/game/' + juego.id" class="hm-row">
                <span class="hm-row__rank">{{ i + 1 }}</span>
                <span class="hm-row__thumb"><GameImage :src="juego.imge_url" variant="thumb" alt="" width="96" height="64" /></span>
                <span class="hm-row__text">
                  <span class="hm-row__name">{{ juego.name }}</span>
                  <span class="hm-row__meta">
                    <span v-if="estadoPorJuego[juego.id]" class="hm-row__owned cw-frame" :class="'cw-frame--' + estadoPorJuego[juego.id]">{{ STATUS_META[estadoPorJuego[juego.id]].label }}</span>
                    <span v-else-if="esFavorito(juego.id)">In your gallery</span>
                    <span v-else>{{ fechaLanzamiento(juego.release_date) }}</span>
                  </span>
                </span>
                <span v-if="juego.metacritic" class="cw-mc" :class="claseMetacritic(juego.metacritic)"><span class="sr-only">Metacritic </span>{{ juego.metacritic }}</span>
              </router-link>
            </li>
          </ol>
        </section>

        <section class="hm-col" aria-labelledby="hm-soon-title">
          <div class="hm-col__head">
            <h2 id="hm-soon-title" class="hm-h3">Coming soon</h2>
            <span class="hm-muted">Most anticipated on RAWG</span>
          </div>
          <ol v-if="proximosLoading" class="hm-rows" aria-hidden="true">
            <li v-for="n in 5" :key="n"><Skeleton width="100%" height="56px" radius="2px" /></li>
          </ol>
          <p v-else-if="proximos.length === 0" class="hm-muted">No upcoming releases found.</p>
          <ol v-else class="hm-rows">
            <li v-for="juego in proximos" :key="juego.id">
              <router-link v-obra="juego" :to="'/game/' + juego.id" class="hm-row">
                <span class="hm-row__date">
                  <span class="hm-row__month">{{ juego.release_date ? mesCorto(juego.release_date) : 'TBA' }}</span>
                  <span v-if="juego.release_date" class="hm-row__day">{{ Number(juego.release_date.split('-')[2]) }}</span>
                </span>
                <span class="hm-row__thumb"><GameImage :src="juego.imge_url" variant="thumb" alt="" width="96" height="64" /></span>
                <span class="hm-row__text">
                  <span class="hm-row__name">{{ juego.name }}</span>
                  <span class="hm-row__meta">
                    <span class="sr-only">{{ fechaLanzamiento(juego.release_date) }}. </span>{{ cuentaAtras(juego.release_date) }}
                  </span>
                </span>
              </router-link>
            </li>
          </ol>
          <div v-if="totalPaginasProximos > 1" class="hm-pager">
            <span class="hm-muted hm-tabular">{{ paginaProximos }} of {{ totalPaginasProximos }}</span>
            <button type="button" class="hm-pager__btn" :disabled="paginaProximos <= 1 || proximosLoading"
              @click="cargarProximos(paginaProximos - 1)" aria-label="Earlier releases">
              <i aria-hidden="true" class="pi pi-arrow-left"></i>
            </button>
            <button type="button" class="hm-pager__btn" :disabled="paginaProximos >= totalPaginasProximos || proximosLoading"
              @click="cargarProximos(paginaProximos + 1)" aria-label="Later releases">
              <i aria-hidden="true" class="pi pi-arrow-right"></i>
            </button>
          </div>
        </section>
      </div>

      <!-- lo que salio tal dia como hoy en otros años -->
      <SalaTalDia class="hm-shell hm-section" />

      <!-- el reto diario -->
      <BannerReto class="hm-shell hm-section" />

      <!-- avance de tendencias -->
      <section class="hm-shell hm-section hm-trend" aria-labelledby="hm-trend-title">
        <div class="hm-head">
          <div class="hm-head__text">
            <h2 id="hm-trend-title" class="hm-h2">Trending in Game Rank</h2>
            <p class="hm-muted">What other players are hanging right now.</p>
          </div>
          <router-link to="/tendencias" class="hm-link">
            See all rankings
            <i aria-hidden="true" class="pi pi-arrow-right"></i>
          </router-link>
        </div>
        <ol v-if="tendenciasLoading" class="hm-grid" aria-hidden="true">
          <li v-for="n in 5" :key="n" class="hm-grid__skel">
            <Skeleton class="hm-grid__skel-art" radius="2px" />
            <Skeleton width="80%" height="1.1rem" radius="2px" />
          </li>
        </ol>
        <p v-else-if="tendencias.length === 0" class="hm-muted">
          Not enough activity yet. Hang and review games to start the rankings.
        </p>
        <ol v-else class="hm-grid hm-grid--ranked">
          <li v-for="(juego, i) in tendencias" :key="juego.id" class="hm-ranked">
            <span class="hm-ranked__no" aria-hidden="true">{{ i + 1 }}</span>
            <span class="sr-only">Number {{ i + 1 }}: </span>
            <MiniCard :game="juego" :status="estadoPorJuego[juego.id] || null" />
            <span class="hm-ranked__stat">{{ etiquetaTendencia(juego) }}</span>
          </li>
        </ol>
      </section>
    </template>
  </div>
</template>

<script>
import jsHome from "./script_home.js";
import Skeleton from "../Skeleton/Skeleton.vue";
import GameImage from "../Image/GameImage.vue";
import MiniCard from "../CardWorld/MiniCard.vue";
import SalaTalDia from "./SalaTalDia.vue";
import BannerReto from "./BannerReto.vue";

export default {
  name: 'Home',
  components: { Skeleton, GameImage, MiniCard, SalaTalDia, BannerReto },
  mixins: [jsHome]
};
</script>

<style scoped src="./style_home.css"></style>
