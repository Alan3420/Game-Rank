<template>
  <div class="tr card-world">
    <div class="tr-shell">

      <header class="tr-head">
        <h1 class="tr-title">{{ $t('tendencias.titulo') }}</h1>
        <p class="tr-lead-text">
          {{ $t('tendencias.entrada') }}
        </p>
      </header>

      <nav v-subrayado class="tr-index" :aria-label="$t('tendencias.indice')">
        <a v-for="sala in salas" :key="sala.key" :href="'#tr-' + sala.slug" class="tr-index__link"
          :aria-current="actual === sala.key ? 'true' : null" @click.prevent="irA(sala)">
          {{ sala.titulo }}
        </a>
      </nav>

      <div v-if="error" class="tr-error" role="alert">
        <p>{{ $t(error) }}</p>
        <button type="button" class="tr-btn" @click="cargar">{{ $t('tendencias.reintentar') }}</button>
      </div>

      <div v-else class="tr-rooms" :aria-busy="loading ? 'true' : 'false'">
        <section v-for="sala in salas" :key="sala.key" :id="'tr-' + sala.slug" class="tr-room"
          :aria-labelledby="'tr-' + sala.slug + '-title'" tabindex="-1">
          <header class="tr-room__head">
            <h2 :id="'tr-' + sala.slug + '-title'" class="tr-h2">{{ sala.titulo }}</h2>
            <p class="tr-muted">{{ sala.descripcion }}</p>
          </header>

          <!-- cargando -->
          <div v-if="loading" class="tr-room__skel" aria-hidden="true">
            <div class="tr-first">
              <Skeleton class="tr-first__skel" radius="2px" />
              <div class="tr-first__text">
                <Skeleton width="70%" height="1.75rem" radius="2px" />
                <Skeleton width="40%" height="1rem" radius="2px" />
              </div>
            </div>
            <Skeleton v-for="n in 4" :key="n" width="100%" height="56px" radius="2px" />
          </div>

          <p v-else-if="!sala.juegos.length" class="tr-empty">
            {{ $t('tendencias.vacia') }}
          </p>

          <template v-else>
            <!-- el primero, colgado en grande -->
            <router-link v-obra="sala.juegos[0]" :to="'/game/' + sala.juegos[0].id" class="tr-first">
              <span class="tr-first__art">
                <GameImage :src="sala.juegos[0].imge_url" variant="crop" alt="" width="600" height="400" />
                <span class="tr-first__luz" aria-hidden="true"></span>
              </span>
              <span class="tr-first__text">
                <span class="tr-first__rank" aria-hidden="true">1</span>
                <span class="sr-only">{{ $t('tendencias.puesto1') }}</span>
                <span class="tr-first__name">{{ sala.juegos[0].name }}</span>
                <span class="tr-first__stat">
                  <strong class="tr-cifra">{{ valorDe(sala.key, sala.juegos[0]) }}</strong>
                  {{ unidadDe(sala.key, sala.juegos[0]) }}
                </span>
                <span class="tr-first__meta">
                  {{ unirDatos(anioDe(sala.juegos[0]), sala.ventaja, sala.juegos[0].stat_count ? resenas(sala.juegos[0].stat_count) : '') }}
                </span>
                <span v-if="estadoDe(sala.juegos[0].id)" class="tr-owned cw-frame" :class="'cw-frame--' + estadoDe(sala.juegos[0].id)">
                  <StatusIcon :status="estadoDe(sala.juegos[0].id)" class="pi" />
                  {{ STATUS_META[estadoDe(sala.juegos[0].id)].label }}
                </span>
              </span>
            </router-link>

            <ol class="tr-list">
              <li v-for="(juego, i) in sala.juegos.slice(1)" :key="juego.id">
                <router-link v-obra="juego" :to="'/game/' + juego.id" class="tr-row">
                  <span class="tr-row__rank"><span class="sr-only">{{ $t('tendencias.puesto') }}</span>{{ sala.puestos[i + 1] }}</span>
                  <span class="tr-row__thumb">
                    <GameImage :src="juego.imge_url" variant="thumb" alt="" width="96" height="64" />
                  </span>
                  <span class="tr-row__text">
                    <span class="tr-row__name">{{ juego.name }}</span>
                    <span class="tr-row__meta">
                      <span v-if="estadoDe(juego.id)" class="tr-owned cw-frame" :class="'cw-frame--' + estadoDe(juego.id)">
                        {{ STATUS_META[estadoDe(juego.id)].label }}
                      </span>
                      <span v-else>{{ anioDe(juego) || $t('tendencias.sinFecha') }}</span>
                    </span>
                  </span>
                  <span class="tr-row__stat">
                    <span class="tr-row__value">
                      <span class="tr-cifra">{{ valorDe(sala.key, juego) }}</span>
                      <span class="tr-row__unit">{{ unidadDe(sala.key, juego) }}</span>
                    </span>
                    <span class="tr-bar" aria-hidden="true">
                      <span class="tr-bar__fill" :style="{ width: proporcion(sala, juego) + '%' }"></span>
                    </span>
                  </span>
                </router-link>
              </li>
            </ol>
          </template>

          <p v-if="!loading" class="tr-note">{{ sala.nota }}</p>
        </section>
      </div>
    </div>
  </div>
</template>

<script>
import tendenciasScript from './script_tendencias.js';
import Skeleton from '../Skeleton/Skeleton.vue';
import GameImage from '../Image/GameImage.vue';
import StatusIcon from '../CardWorld/StatusIcon.vue';

export default {
  name: 'Tendencias',
  components: { Skeleton, GameImage, StatusIcon },
  mixins: [tendenciasScript]
};
</script>

<style scoped src="./styles_tendencias.css"></style>
