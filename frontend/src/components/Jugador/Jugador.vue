<template>
  <div ref="raiz" class="ju card-world">

    <!-- cargando -->
    <div v-if="cargando" class="ju-shell ju-skel" aria-busy="true">
      <span class="sr-only" role="status">Loading</span>
      <Skeleton width="min(520px, 85%)" height="clamp(3rem, 7vw, 5.5rem)" radius="2px" />
      <Skeleton width="min(620px, 100%)" height="1.4rem" radius="2px" />
      <Skeleton class="ju-skel__art" radius="2px" />
    </div>

    <!-- no existe, esta oculta o ha fallado -->
    <div v-else-if="error" class="ju-shell ju-missing" role="alert">
      <template v-if="error === 'not-found'">
        <h1 class="ju-missing__title">This gallery isn't on view.</h1>
        <p class="ju-muted">Nobody goes by @{{ route.params.nickname }}, or they keep their gallery to themselves.</p>
      </template>
      <template v-else>
        <h1 class="ju-missing__title">This gallery didn't open.</h1>
        <p class="ju-muted">Check your connection and try again in a moment.</p>
      </template>
      <div class="ju-actions">
        <button v-if="error !== 'not-found'" type="button" class="ju-btn ju-btn--solid" @click="cargar">Try again</button>
        <router-link :to="esInvitado ? '/' : '/content/overview'" class="ju-btn ju-btn--line">
          {{ esInvitado ? 'Go to the home page' : 'Browse the catalog' }}
        </router-link>
      </div>
    </div>

    <div v-else class="ju-shell">
      <!-- solo la ve su dueño -->
      <p v-if="galeria.is_owner" class="ju-owner">
        <i aria-hidden="true" class="pi" :class="galeria.public ? 'pi-eye' : 'pi-eye-slash'"></i>
        <span v-if="galeria.public">This is how others see your gallery.</span>
        <span v-else>Your gallery is hidden. Only you can open this page.</span>
        <router-link to="/profile">Back to your profile</router-link>
      </p>

      <header class="ju-head">
        <div class="ju-head__id">
          <h1 class="ju-name">@{{ galeria.nickname }}</h1>
          <p v-if="galeria.since" class="ju-muted">On Game Rank since {{ galeria.since }}</p>
        </div>
        <button v-if="galeria.public" type="button" class="ju-btn ju-btn--line" @click="compartir">
          <i aria-hidden="true" class="pi" :class="copiado ? 'pi-check' : 'pi-share-alt'"></i>
          <span aria-live="polite">{{ copiado ? 'Link copied' : 'Share gallery' }}</span>
        </button>
      </header>

      <p v-if="galeria.games.length || galeria.reviews.length" class="ju-text">
        <template v-if="galeria.games.length">
          <strong>{{ galeria.games.length }}</strong> {{ galeria.games.length === 1 ? 'game hangs' : 'games hang' }} here<template v-if="resumen">: {{ resumen }}</template>.
        </template>
        <template v-if="galeria.reviews.length">
          <strong>{{ galeria.reviews.length }}</strong> {{ galeria.reviews.length === 1 ? 'review' : 'reviews' }}, <strong>{{ media }}</strong> out of 5 on average.
        </template>
      </p>
      <p v-else class="ju-text">The walls are still bare. Nothing has been hung here yet.</p>

      <!-- la pieza central: lo que mejor ha puntuado, con lo que dijo de ello -->
      <section v-if="destacadas.length" class="ju-top" aria-labelledby="ju-top-title">
        <h2 id="ju-top-title" class="ju-h2">Rated highest</h2>
        <ul class="ju-top__wall">
          <li v-for="(r, i) in destacadas" :key="r.id_comment" class="ju-work">
            <router-link v-obra="r.game" :to="'/game/' + r.id_game_api" class="ju-work__frame" tabindex="-1" aria-hidden="true">
              <GameImage :src="r.game.imge_url" alt="" :variant="i === 0 ? 'wide' : 'crop'" width="1280" height="720" :eager="i === 0" />
              <span class="ju-work__luz"></span>
            </router-link>
            <div class="ju-work__label">
              <h3 class="ju-work__name"><router-link :to="'/game/' + r.id_game_api">{{ r.game.name }}</router-link></h3>
              <Estrellas :nota="r.rating" />
              <p class="ju-work__quote">{{ r.description }}</p>
            </div>
          </li>
        </ul>
      </section>

      <!-- las salas con algo colgado -->
      <section v-for="sala in salas" :key="sala.clave" class="ju-room cw-frame" :class="sala.estado ? 'cw-frame--' + sala.estado : ''"
        :aria-labelledby="'ju-room-' + sala.clave">
        <header class="ju-room__head">
          <h2 :id="'ju-room-' + sala.clave" class="ju-h2">
            <StatusIcon v-if="sala.estado" :status="sala.estado" class="ju-room__icon" />
            {{ sala.titulo }} <span class="ju-n">{{ sala.juegos.length }}</span>
          </h2>
        </header>
        <ul class="ju-wall">
          <li v-for="juego in sala.juegos" :key="juego.id">
            <MiniCard :game="juego" :status="juego.status || null" :show-status-label="false" />
          </li>
        </ul>
      </section>

      <section v-if="otrasResenas.length" class="ju-room" aria-labelledby="ju-rev-title">
        <header class="ju-room__head">
          <h2 id="ju-rev-title" class="ju-h2">{{ destacadas.length ? 'More reviews' : 'Reviews' }} <span class="ju-n">{{ otrasResenas.length }}</span></h2>
        </header>
        <div>
          <ul class="ju-reviews">
            <li v-for="r in resenasVisibles" :key="r.id_comment" class="ju-review">
              <div class="ju-review__head">
                <h3 class="ju-review__game"><router-link :to="'/game/' + r.id_game_api">{{ r.game.name }}</router-link></h3>
                <Estrellas :nota="r.rating" />
              </div>
              <p class="ju-review__body">{{ r.description }}</p>
              <p class="ju-review__date">{{ formatearFechaCorta(r.date_of_update || r.date_of_comment) }}</p>
            </li>
          </ul>
          <button v-if="hayMasResenas" type="button" class="ju-text-btn" :aria-expanded="verTodas" @click="verTodas = !verTodas">
            {{ verTodas ? 'Show fewer' : 'Show all ' + otrasResenas.length + ' reviews' }}
          </button>
        </div>
      </section>

      <aside v-if="esInvitado" class="ju-invite">
        <p class="ju-invite__text">Hang the games you play in a gallery like this one.</p>
        <router-link to="/register" class="ju-btn ju-btn--solid">Open your gallery</router-link>
      </aside>

      <p class="ju-credit">Game data and images from RAWG</p>
    </div>
  </div>
</template>

<script>
// las luces se encienden una vez: al volver de una ficha la galeria ya esta
// abierta, y la obra que regresa necesita su hueco a la vista
const encendidas = new Set();
</script>

<script setup>
import { computed, h, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import GameImage from '../Image/GameImage.vue';
import MiniCard from '../CardWorld/MiniCard.vue';
import Skeleton from '../Skeleton/Skeleton.vue';
import StatusIcon from '../CardWorld/StatusIcon.vue';
import { obtenerGaleriaPublica } from '../../services/jugador.js';
import { estadoAutenticacion } from '../../store/autenticacion.js';
import { formatearFechaCorta } from '../../utils/formatoFecha.js';
import { STATUS_META } from '../../utils/statusMeta.js';
import { prepararEntradas } from '../../utils/entradas.js';

// La galeria de un jugador vista por los demas (/u/<nickname>)

const VISIBLES = 4;
const SALAS = ['jugando', 'completado', 'pausado', 'pendiente'];

const route = useRoute();
const galeria = ref(null);
const cargando = ref(true);
const error = ref('');
const verTodas = ref(false);
const copiado = ref(false);
const raiz = ref(null);
let temporizador = 0;
let entradas = null;

const esInvitado = computed(() => !estadoAutenticacion.cargando && !estadoAutenticacion.usuario);

function Estrellas({ nota }) {
  return h('span', { class: 'ju-stars', role: 'img', 'aria-label': 'Rated ' + nota + ' out of 5' },
    [1, 2, 3, 4, 5].map((n) => h('i', { class: ['pi', n <= nota ? 'pi-star-fill' : 'pi-star'] })));
}
Estrellas.props = ['nota'];

const salas = computed(() => {
  const juegos = galeria.value.games;
  const lista = SALAS.map((estado) => ({
    clave: estado, estado, titulo: STATUS_META[estado].label, juegos: juegos.filter((j) => j.status === estado),
  }));
  lista.push({ clave: 'otros', estado: null, titulo: 'Also on the wall', juegos: juegos.filter((j) => !SALAS.includes(j.status)) });
  return lista.filter((sala) => sala.juegos.length);
});

const resumen = computed(() => salas.value
  .filter((sala) => sala.estado)
  .map((sala) => sala.juegos.length + ' ' + sala.titulo.toLowerCase())
  .join(', '));

const media = computed(() => {
  const notas = galeria.value.reviews.map((r) => r.rating);
  return (Math.round(notas.reduce((a, b) => a + b, 0) / notas.length * 10) / 10).toString();
});

// hasta tres obras con 4 o 5 estrellas y portada; a igual nota, la reseña
// mas reciente (llegan ya en ese orden)
const destacadas = computed(() => galeria.value.reviews
  .filter((r) => r.rating >= 4 && r.game.imge_url)
  .sort((a, b) => b.rating - a.rating)
  .slice(0, 3));

const otrasResenas = computed(() => galeria.value.reviews.filter((r) => !destacadas.value.includes(r)));
// esconder una sola reseña no ahorra nada: el botón ocupa casi lo mismo
const hayMasResenas = computed(() => otrasResenas.value.length > VISIBLES + 1);
const resenasVisibles = computed(() => verTodas.value || !hayMasResenas.value ? otrasResenas.value : otrasResenas.value.slice(0, VISIBLES));

async function cargar() {
  const nickname = route.params.nickname;
  cargando.value = true;
  error.value = '';
  verTodas.value = false;
  try {
    const datos = await obtenerGaleriaPublica(nickname);
    // si mientras tanto se ha ido a otra galeria, esta ya no vale
    if (nickname !== route.params.nickname) return;
    galeria.value = datos;
    document.title = 'Game Rank - @' + datos.nickname;
  } catch (e) {
    if (nickname !== route.params.nickname) return;
    error.value = e.response && e.response.status === 404 ? 'not-found' : 'red';
  }
  cargando.value = false;
  if (!error.value) encender(galeria.value.nickname);
}

async function encender(nickname) {
  if (entradas) entradas.disconnect();
  entradas = null;
  if (encendidas.has(nickname)) return;
  encendidas.add(nickname);
  await nextTick();
  entradas = prepararEntradas(raiz.value, '.ju-head, .ju-text, .ju-work, .ju-room, .ju-wall > li, .ju-review');
}

async function compartir() {
  const url = window.location.origin + '/u/' + galeria.value.nickname;
  // el menu de compartir del movil; en escritorio se copia el enlace
  if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ title: '@' + galeria.value.nickname + ' on Game Rank', url }); } catch (e) { /* cancelado */ }
    return;
  }
  try {
    await navigator.clipboard.writeText(url);
    copiado.value = true;
    clearTimeout(temporizador);
    temporizador = setTimeout(() => { copiado.value = false; }, 2000);
  } catch (e) { /* sin permiso de portapapeles no pasa nada */ }
}

watch(() => route.params.nickname, (nickname) => { if (nickname) cargar(); }, { immediate: true });
onBeforeUnmount(() => {
  clearTimeout(temporizador);
  if (entradas) entradas.disconnect();
});
</script>

<style scoped>
.ju {
  --ju-gutter: clamp(16px, 4vw, 48px);
  padding-bottom: clamp(64px, 8vw, 112px);
}

.ju-shell {
  box-sizing: border-box;
  max-width: 1320px;
  margin: 0 auto;
  padding: clamp(40px, 6vw, 80px) var(--ju-gutter) 0;
}

.ju-muted { margin: 0; color: var(--gd-ink-3); font-size: 0.9375rem; }

.ju-h2 {
  display: flex;
  align-items: baseline;
  gap: 12px;
  margin: 0;
  font-family: var(--gd-font-display);
  font-size: clamp(1.75rem, 2.6vw, 2.25rem);
  font-weight: 400;
  line-height: 1.05;
  color: var(--gd-ink);
}

.ju-n {
  font-family: var(--gd-font-text);
  font-size: 1rem;
  color: var(--gd-ink-3);
  font-variant-numeric: tabular-nums;
}

/* ── botones ── */
.ju-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 20px;
  border: 1px solid transparent;
  border-radius: 2px;
  background: none;
  font-size: 0.9375rem;
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  transition: opacity 150ms ease, border-color 150ms ease, transform 160ms var(--gd-ease);
}

.ju-btn:active { transform: scale(0.98); }
.ju-btn--solid { background: var(--gd-ink); color: var(--gd-ground); }
.ju-btn--line { border-color: var(--gd-rule-strong); color: var(--gd-ink); }

.ju-actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 28px; }

.ju-text-btn {
  margin-top: 20px;
  padding: 6px 0;
  border: 0;
  background: none;
  color: var(--gd-ink);
  font-size: 0.9375rem;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 4px;
  cursor: pointer;
}

/* ── estados de la pagina ── */
.ju-skel { display: grid; gap: 24px; }
.ju-skel .ju-skel__art { width: 100%; height: auto; aspect-ratio: 21 / 9; margin-top: 24px; }

.ju-missing__title {
  max-width: 18ch;
  margin: 0 0 16px;
  font-family: var(--gd-font-display);
  font-size: clamp(2.25rem, 5vw, 4rem);
  font-weight: 400;
  line-height: 1;
  color: var(--gd-ink);
  text-wrap: balance;
}

.ju-missing .ju-muted { max-width: 52ch; font-size: 1.0625rem; line-height: 1.6; overflow-wrap: anywhere; }

/* ── entrada ── */
.ju-owner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 10px;
  margin: 0 0 clamp(28px, 4vw, 48px);
  padding: 12px 16px;
  border: 1px solid var(--gd-rule);
  border-radius: 2px;
  background: var(--gd-face);
  color: var(--gd-ink-2);
  font-size: 0.9375rem;
}

.ju-owner a { color: var(--gd-ink); font-weight: 600; text-underline-offset: 4px; }

.ju-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px 32px;
}

.ju-head__id { min-width: 0; }

.ju-name {
  margin: 0 0 14px;
  font-family: var(--gd-font-display);
  font-size: clamp(2.5rem, 6vw, 5rem);
  font-weight: 400;
  line-height: 1;
  letter-spacing: -0.02em;
  color: var(--gd-ink);
  overflow-wrap: anywhere;
}

.ju-text {
  max-width: 62ch;
  margin: clamp(24px, 3vw, 36px) 0 0;
  color: var(--gd-ink-2);
  font-size: clamp(1.0625rem, 1.4vw, 1.25rem);
  line-height: 1.6;
}

.ju-text strong { color: var(--gd-ink); font-weight: 600; font-variant-numeric: tabular-nums; }

/* ── lo mejor puntuado: una obra grande con su cartela y dos debajo ── */
.ju-top { margin-top: clamp(48px, 6vw, 80px); }

.ju-top__wall {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: clamp(40px, 5vw, 64px) clamp(24px, 3vw, 48px);
  margin: clamp(24px, 3vw, 36px) 0 0;
  padding: 0;
  list-style: none;
}

.ju-work { display: grid; align-content: start; gap: 22px; grid-column: span 6; }

.ju-work:first-child {
  grid-column: 1 / -1;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  align-items: end;
  gap: clamp(24px, 4vw, 64px);
}

.ju-work__frame {
  position: relative;
  display: block;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  background: var(--gd-skel);
}

.ju-work__frame :deep(img) {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 700ms var(--gd-ease);
}

/* el marco flotante de la ficha */
.ju-work__frame::after {
  content: "";
  position: absolute;
  inset: 0;
  border: 1px solid var(--gd-fillet);
  box-shadow: inset 0 0 0 5px var(--gd-fillet-gap), inset 0 0 0 6px var(--gd-fillet-inner);
  pointer-events: none;
}

.ju-work__label { display: grid; justify-items: start; gap: 12px; }

.ju-work__name {
  margin: 0;
  font-family: var(--gd-font-display);
  font-size: 1.5rem;
  font-weight: 400;
  line-height: 1.1;
  text-wrap: balance;
}

.ju-work:first-child .ju-work__name { font-size: clamp(2rem, 3.4vw, 3rem); line-height: 1.02; }

.ju-work__name a,
.ju-review__game a {
  color: var(--gd-ink);
  text-decoration: underline;
  text-decoration-color: transparent;
  text-underline-offset: 4px;
  transition: text-decoration-color 150ms ease;
}

.ju-work__quote {
  max-width: 52ch;
  margin: 0;
  color: var(--gd-ink-2);
  font-size: 1rem;
  line-height: 1.6;
  overflow-wrap: anywhere;
}

.ju-work:first-child .ju-work__quote { font-size: clamp(1.0625rem, 1.4vw, 1.25rem); }

.ju-stars { display: inline-flex; gap: 3px; color: var(--gd-star); font-size: 0.8125rem; }
.ju-stars :deep(.pi-star) { color: var(--gd-rule-strong); }

/* ── salas ── */
.ju-room {
  display: grid;
  grid-template-columns: minmax(180px, 3fr) minmax(0, 9fr);
  align-items: start;
  gap: 24px clamp(32px, 4vw, 64px);
  margin-top: clamp(40px, 5vw, 64px);
  padding-top: clamp(28px, 3vw, 40px);
  border-top: 1px solid var(--gd-rule);
}

.ju-room__head { position: sticky; top: calc(var(--sh-head, 72px) + 24px); }
.ju-room__icon { align-self: center; color: var(--gd-frame); font-size: 1rem; }

.ju-wall {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: clamp(32px, 3.6vw, 48px) clamp(20px, 2.2vw, 32px);
  margin: 0;
  padding: 0;
  list-style: none;
}

.ju-reviews { margin: 0; padding: 0; list-style: none; }
.ju-review { display: grid; gap: 10px; padding: 24px 0; border-bottom: 1px solid var(--gd-rule); }
.ju-review:first-child { padding-top: 0; }
.ju-review__head { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; }
.ju-review__game { margin: 0; font-family: var(--gd-font-display); font-size: 1.375rem; font-weight: 400; line-height: 1.2; }
.ju-review__body { max-width: 62ch; margin: 0; color: var(--gd-ink-2); line-height: 1.6; overflow-wrap: anywhere; }
.ju-review__date { margin: 0; color: var(--gd-ink-3); font-size: 0.8125rem; }

.ju-invite {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 24px 40px;
  margin-top: clamp(56px, 7vw, 96px);
  padding: clamp(28px, 4vw, 48px);
  border: 1px solid var(--gd-rule);
  border-radius: 2px;
  background: var(--gd-face);
}

.ju-invite__text {
  max-width: 24ch;
  margin: 0;
  font-family: var(--gd-font-display);
  font-size: clamp(1.5rem, 2.6vw, 2.25rem);
  line-height: 1.1;
  color: var(--gd-ink);
  text-wrap: balance;
}

.ju-credit { margin: clamp(40px, 5vw, 64px) 0 0; color: var(--gd-ink-3); font-size: 0.8125rem; }

/* ── las luces: cada sala se enciende al llegar a ella ──
   data-entra lo pone utils/entradas.js: sin el, todo esta a la vista */
.ju-room { position: relative; }

/* la linea de la sala se tiende con su color y se enfria */
.ju-room::before {
  content: "";
  position: absolute;
  top: -1px;
  left: 0;
  right: 0;
  height: 1px;
  background: var(--gd-frame, var(--gd-brass));
  transform-origin: left;
  opacity: 0;
}

.ju-work__luz {
  position: absolute;
  inset: 0;
  opacity: 0;
  background: linear-gradient(to bottom, rgba(255, 240, 210, 0.8), rgba(255, 240, 210, 0.2) 65%, transparent);
  mix-blend-mode: soft-light;
  pointer-events: none;
}

.ju-head[data-entra="espera"],
.ju-text[data-entra="espera"],
.ju-review[data-entra="espera"],
.ju-wall > li[data-entra="espera"],
.ju-room[data-entra="espera"] > .ju-room__head,
.ju-work[data-entra="espera"] .ju-work__label { opacity: 0; }

.ju-room[data-entra="espera"] { border-top-color: transparent; }
.ju-work[data-entra="espera"] .ju-work__frame :deep(img) { opacity: 0.16; }

.ju-head[data-entra="si"] { animation: ju-llegar 760ms var(--gd-ease) backwards; }
.ju-text[data-entra="si"] { animation: ju-llegar 760ms var(--gd-ease) 120ms backwards; }
.ju-review[data-entra="si"] { animation: ju-llegar 560ms var(--gd-ease) var(--turno) backwards; }

.ju-work[data-entra="si"] .ju-work__frame :deep(img) { animation: ju-encender 1100ms cubic-bezier(0.3, 0, 0.2, 1) var(--turno) backwards; }
.ju-work[data-entra="si"] .ju-work__luz { animation: ju-luz 1700ms ease-in-out calc(var(--turno) + 250ms); }
.ju-work[data-entra="si"] .ju-work__label { animation: ju-llegar 620ms var(--gd-ease) calc(var(--turno) + 420ms) backwards; }

/* su nota se enciende estrella a estrella */
.ju-work[data-entra="si"] .ju-stars :deep(i) { animation: ju-estrella 420ms var(--gd-ease) calc(var(--turno) + 700ms) backwards; }
.ju-work[data-entra="si"] .ju-stars :deep(i:nth-child(2)) { animation-delay: calc(var(--turno) + 765ms); }
.ju-work[data-entra="si"] .ju-stars :deep(i:nth-child(3)) { animation-delay: calc(var(--turno) + 830ms); }
.ju-work[data-entra="si"] .ju-stars :deep(i:nth-child(4)) { animation-delay: calc(var(--turno) + 895ms); }
.ju-work[data-entra="si"] .ju-stars :deep(i:nth-child(5)) { animation-delay: calc(var(--turno) + 960ms); }

.ju-room[data-entra="si"]::before { animation: ju-linea 1500ms var(--gd-ease) var(--turno) backwards; }
.ju-room[data-entra="si"] > .ju-room__head { animation: ju-llegar 620ms var(--gd-ease) calc(var(--turno) + 140ms) backwards; }

.ju-wall > li { transform-origin: 50% -10px; }
.ju-wall > li[data-entra="si"] { animation: ju-colgar 760ms linear calc(var(--turno) + 120ms) backwards; }

@keyframes ju-llegar { from { opacity: 0; transform: translateY(14px); } }
@keyframes ju-encender { from { opacity: 0.16; } }
@keyframes ju-luz { 40% { opacity: 1; } }
@keyframes ju-estrella { from { opacity: 0; transform: scale(0.4); } }

@keyframes ju-linea {
  0% { opacity: 1; transform: scaleX(0); }
  60% { opacity: 1; transform: none; }
  100% { opacity: 0; transform: none; }
}

@keyframes ju-colgar {
  0% { opacity: 0; transform: translateY(-16px) rotate(-1.4deg); animation-timing-function: cubic-bezier(0.3, 0.6, 0.4, 1); }
  42% { opacity: 1; transform: translateY(0) rotate(0.8deg); animation-timing-function: ease-in-out; }
  72% { transform: rotate(-0.3deg); animation-timing-function: ease-in-out; }
}

@media (hover: hover) and (pointer: fine) {
  .ju-btn--solid:hover { opacity: 0.88; }
  .ju-btn--line:hover { border-color: var(--gd-ink); }
  .ju-work__name a:hover, .ju-review__game a:hover { text-decoration-color: currentColor; }
  .ju-work__frame:hover :deep(img) { transform: scale(1.02); }
}

@media (max-width: 900px) {
  .ju-room, .ju-work:first-child { grid-template-columns: minmax(0, 1fr); }
  .ju-room__head { position: static; }
  .ju-work:first-child { gap: 22px; }
}

@media (max-width: 760px) {
  .ju-work { grid-column: 1 / -1; }
  .ju-wall { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 32px 16px; }
  .ju-head .ju-btn, .ju-invite .ju-btn { width: 100%; }
}

@media (prefers-reduced-motion: reduce) {
  .ju-work__frame :deep(img) { transition: none; }
}
</style>
