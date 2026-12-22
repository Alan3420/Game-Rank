<template>
    <div class="gx card-world">

        <!-- Cargando: la sala a oscuras con el hueco de la obra -->
        <div v-if="loading && !game" class="gx-loading" aria-busy="true" aria-label="Loading game">
            <Skeleton class="gx-loading__art" radius="0" />
            <div class="gx-loading__title">
                <Skeleton width="min(520px, 70%)" height="3.75rem" radius="2px" />
                <Skeleton width="min(240px, 40%)" height="1rem" radius="2px" />
            </div>
        </div>

        <!-- Error -->
        <div v-else-if="!game" class="gx-error">
            <h1 class="gx-error__title">This game didn't load.</h1>
            <p class="gx-muted">{{ errorMessage || 'Go back to the catalog and open it again, or reload the page.' }}</p>
            <button type="button" class="gx-btn gx-btn--line" @click="volver">
                <i aria-hidden="true" class="pi pi-arrow-left"></i>
                {{ esInvitado ? 'Go to the home page' : 'Back to the catalog' }}
            </button>
        </div>

        <!-- La exposicion -->
        <article v-else ref="expo" :key="game.id" class="gx-expo" aria-labelledby="gd-title" :aria-busy="loading">

            <!-- 1 · Entrada: el arte a pantalla completa se cuelga en la pared -->
            <section class="gx-stage" data-expo="stage">
                <div class="gx-stage__pin" data-expo="pin" data-tema-foto>
                    <div class="gx-stage__light" data-expo="light" aria-hidden="true"></div>

                    <figure v-cuelga="game.id" class="gx-hang" data-expo="hang">
                        <div class="gx-hang__art" data-obra-llegada>
                            <ArteObra :src="game.imge_url" :alt="`Key art of ${game.name}`" :miniatura="game.previa" />
                        </div>
                        <div class="gx-hang__frame" data-expo="frame" aria-hidden="true"></div>
                    </figure>

                    <p class="gx-plate" data-expo="plate" aria-hidden="true">
                        <span class="gx-plate__name">{{ game.name }}</span>
                        <span>{{ unirDatos(anioDe(game.release_date), desarrolladores) }}</span>
                    </p>

                    <div class="gx-stage__shade" data-expo="shade" data-obra-encima="sombra" aria-hidden="true"></div>

                    <header class="gx-title" data-expo="title" data-obra-encima="titulo">
                        <button type="button" class="gx-back" @click="volver">
                            <i aria-hidden="true" class="pi pi-arrow-left"></i>
                            {{ esInvitado ? 'Home' : 'Catalog' }}
                        </button>
                        <h1 id="gd-title" class="gx-title__name">{{ game.name }}</h1>
                        <p class="gx-title__meta">
                            {{ unirDatos(anioDe(game.release_date), generos) }}
                        </p>
                    </header>

                    <p class="gx-cue" data-expo="cue" data-obra-encima="pie" aria-hidden="true">
                        <span>Scroll</span>
                        <i class="pi pi-arrow-down"></i>
                    </p>
                </div>
            </section>

            <template v-if="!loading">
            <!-- 2 · La cartela: ficha tecnica, notas y descripcion -->
            <section class="gx-room gx-label" aria-label="About the game">
                <div class="gx-label__card" data-reveal>
                    <p class="gx-label__name" aria-hidden="true">{{ game.name }}</p>

                    <div class="gx-scores">
                        <div class="gx-score">
                            <span v-if="game.metacritic" class="gx-score__num">{{ game.metacritic }}</span>
                            <span v-else class="gx-score__num is-empty"><span aria-hidden="true">—</span><span class="sr-only">No score yet</span></span>
                            <span class="gx-score__label">Metacritic</span>
                        </div>
                        <div class="gx-score">
                            <span v-if="communityAvg > 0" class="gx-score__num">{{ communityAvg }}</span>
                            <span v-else class="gx-score__num is-empty"><span aria-hidden="true">—</span><span class="sr-only">No ratings yet</span></span>
                            <span class="gx-score__label">Community, out of 5</span>
                        </div>
                    </div>

                    <!-- la nota de cada plataforma, cuando hay mas de una -->
                    <p v-if="game.metacritic_platforms?.length > 1" class="gx-by-platform">
                        <span class="sr-only">Metacritic by platform:</span>
                        <span v-for="nota in game.metacritic_platforms" :key="nota.platform" class="gx-by-platform__item">
                            {{ nota.platform }} <span class="gx-by-platform__score">{{ nota.score }}</span>
                        </span>
                    </p>

                    <dl class="gx-facts">
                        <div>
                            <dt>Released</dt>
                            <dd>{{ formatearFecha(game.release_date) || 'Unknown' }}</dd>
                        </div>
                        <div v-if="desarrolladores">
                            <dt>{{ game.developers.length === 1 ? 'Studio' : 'Studios' }}</dt>
                            <dd class="gx-makers">
                                <template v-for="(d, i) in game.developers" :key="d.id">
                                    <router-link v-if="d.id" :to="'/studio/' + d.id" class="gx-maker">{{ d.name }}</router-link>
                                    <span v-else>{{ d.name }}</span><span v-if="i < game.developers.length - 1">, </span>
                                </template>
                            </dd>
                        </div>
                        <div v-if="editoras">
                            <dt>{{ game.publishers.length === 1 ? 'Publisher' : 'Publishers' }}</dt>
                            <dd class="gx-makers">
                                <template v-for="(p, i) in game.publishers" :key="p.id">
                                    <router-link v-if="p.id" :to="'/publisher/' + p.id" class="gx-maker">{{ p.name }}</router-link>
                                    <span v-else>{{ p.name }}</span><span v-if="i < game.publishers.length - 1">, </span>
                                </template>
                            </dd>
                        </div>
                        <div v-if="generos">
                            <dt>Genres</dt>
                            <dd>{{ generos }}</dd>
                        </div>
                        <div v-if="game.platforms?.length">
                            <dt>Platforms</dt>
                            <dd>{{ game.platforms.map(function (p) { return p.name; }).join(', ') }}</dd>
                        </div>
                        <div v-if="game.age_rating">
                            <dt>Age rating</dt>
                            <dd>ESRB {{ game.age_rating }}</dd>
                        </div>
                        <div v-if="game.alternative_names?.length">
                            <dt>Also known as</dt>
                            <dd lang="und">{{ game.alternative_names.join(' · ') }}</dd>
                        </div>
                    </dl>

                    <ul v-if="enlacesDelJuego.length" class="gx-links">
                        <li v-for="enlace in enlacesDelJuego" :key="enlace.url">
                            <button type="button" class="gx-link" @click="abrirEnlaceExterno(enlace.url, enlace.destino)">
                                {{ enlace.label }}
                                <i aria-hidden="true" class="pi pi-arrow-up-right"></i>
                            </button>
                        </li>
                    </ul>

                    <p class="gx-label__credit">Catalog no. {{ game.id }} · Data from RAWG</p>
                </div>

                <div class="gx-about" data-reveal>
                    <h2 class="gx-h2">About the game</h2>
                    <div id="gd-about-text" class="gx-prose" :class="{ 'is-clamped': descripcionLarga && !descripcionAbierta }"
                        v-html="descripcionSanitizada || '<p>Description not available.</p>'"></div>
                    <button v-if="descripcionLarga" type="button" class="gx-text-btn"
                        aria-controls="gd-about-text" :aria-expanded="descripcionAbierta"
                        @click="descripcionAbierta = !descripcionAbierta">
                        {{ descripcionAbierta ? 'Show less' : 'Read more' }}
                    </button>

                    <div v-if="game.team?.length" class="gx-credits">
                        <h3 class="gx-h3">Credits</h3>
                        <ul class="gx-credits__list">
                            <li v-for="member in game.team" :key="member.id">
                                <router-link v-if="member.id" :to="'/creator/' + member.id" class="gx-credits__name gx-maker">{{ member.name }}</router-link>
                                <span v-else class="gx-credits__name">{{ member.name }}</span>
                                <span class="gx-muted">{{ member.roles.join(', ') || 'Team' }}</span>
                            </li>
                        </ul>
                    </div>

                    <div v-if="game.stores?.length" class="gx-stores">
                        <h3 class="gx-h3">Where to buy</h3>
                        <ul class="gx-stores__list">
                            <li v-for="store in game.stores" :key="store.id">
                                <button type="button" class="gx-store" @click="abrirEnlaceExterno(store.url, store.name)">
                                    <i aria-hidden="true" :class="'pi ' + obtenerIconoDeTienda(store.slug)"></i>
                                    {{ store.name }}
                                    <i aria-hidden="true" class="pi pi-arrow-up-right gx-store__ext"></i>
                                </button>
                            </li>
                        </ul>
                    </div>
                </div>
            </section>

            <!-- 2b · Entre jugadores: lo que cuenta la comunidad de RAWG -->
            <section v-if="hayDatosDeJugadores" class="gx-room" aria-labelledby="gd-players-title">
                <header class="gx-room__head" data-reveal>
                    <h2 id="gd-players-title" class="gx-h2">Among players</h2>
                    <p class="gx-muted">From RAWG's community</p>
                </header>
                <SalaJugadores :game="game" @cambia-altura="cambiosSalaJugadores++" />
            </section>

            <!-- 3 · El pasillo: trailers y capturas -->
            <section v-if="mediaItems.length" class="gx-corridor" data-expo="corridor" data-tema-foto aria-labelledby="gd-media-title">
                <header class="gx-corridor__head">
                    <h2 id="gd-media-title" class="gx-h2">Trailers and screenshots</h2>
                    <p class="gx-muted">via RAWG</p>
                </header>
                <ul class="gx-corridor__track" data-expo="track" tabindex="0" aria-labelledby="gd-media-title">
                    <li v-for="(item, i) in mediaItems" :key="i" class="gx-piece" data-tema-foto>
                        <div class="gx-piece__frame" data-tema-vivo>
                            <video v-if="item.type === 'video'" :src="item.url" :poster="item.preview" controls preload="none"
                                playsinline width="1280" height="720" :aria-label="`${game.name}, trailer`"></video>
                            <button v-else type="button" class="gx-piece__ver" :aria-label="`Enlarge screenshot ${capturas.indexOf(item) + 1}`"
                                @click="$refs.visor.abrir(capturas.indexOf(item))">
                                <img :src="item.url" :alt="`${game.name}, screenshot ${i + 1}`" width="1280" height="720"
                                    loading="lazy" decoding="async" />
                                <i aria-hidden="true" class="pi pi-search-plus gx-piece__lupa"></i>
                            </button>
                        </div>
                        <p class="gx-piece__cap">
                            <span class="sr-only">{{ item.type === 'video' ? 'Trailer' : 'Screenshot' }} {{ i + 1 }} of {{ mediaItems.length }}</span>
                            <span class="gx-piece__n" aria-hidden="true">{{ String(i + 1).padStart(2, '0') }}</span>
                            <span class="gx-piece__rule" aria-hidden="true"></span>
                            <span class="gx-piece__total" aria-hidden="true">{{ String(mediaItems.length).padStart(2, '0') }}</span>
                        </p>
                    </li>
                </ul>
            </section>

            <!-- 4 · La vitrina: logros por rareza -->
            <section v-if="logros.length" class="gx-room" aria-labelledby="gd-ach-title">
                <header class="gx-room__head" data-reveal>
                    <h2 id="gd-ach-title" class="gx-h2">Achievements <span class="gx-count">{{ logros.length }}</span></h2>
                    <p class="gx-legend">
                        <span><i aria-hidden="true" class="pi pi-star-fill gx-rarity gx-rarity--rare"></i>Rare, under 10%</span>
                        <span><i aria-hidden="true" class="pi pi-stop gx-rarity gx-rarity--uncommon"></i>Uncommon, under 40%</span>
                        <span><i aria-hidden="true" class="pi pi-circle-fill gx-rarity gx-rarity--common"></i>Common</span>
                    </p>
                </header>
                <ul class="gx-ach" data-reveal-group>
                    <li v-for="logro in logros" :key="logro.id" class="gx-ach__item" :class="'gx-ach__item--' + logroRareza(logro.percent)">
                        <span class="gx-ach__img">
                            <GameImage v-if="logro.image" :src="logro.image" alt="" width="96" height="96" />
                            <i aria-hidden="true" v-else class="pi pi-trophy"></i>
                        </span>
                        <span class="gx-ach__text">
                            <span class="gx-ach__name">{{ logro.name }}</span>
                            <span v-if="logro.description" class="gx-ach__desc">{{ logro.description }}</span>
                            <span class="gx-ach__pct">
                                <i aria-hidden="true" class="pi gx-rarity" :class="{ 'pi-star-fill gx-rarity--rare': logroRareza(logro.percent) === 'rareza-raro', 'pi-stop gx-rarity--uncommon': logroRareza(logro.percent) === 'rareza-infrecuente', 'pi-circle-fill gx-rarity--common': logroRareza(logro.percent) === 'rareza-comun' }"></i>
                                <template v-if="logro.percent !== null">{{ logro.percent.toFixed(1) }}% of players</template>
                                <template v-else>Rarity unknown</template>
                            </span>
                        </span>
                    </li>
                </ul>
            </section>

            <!-- 5 · El libro de visitas: reseñas -->
            <section id="gd-reviews" class="gx-room" aria-labelledby="gd-reviews-title">
                <header class="gx-room__head" data-reveal>
                    <h2 id="gd-reviews-title" class="gx-h2">Reviews <span class="gx-count">{{ totalComments }}</span></h2>
                </header>

                <div class="gx-reviews">
                    <div v-if="esInvitado" class="gx-form gx-form--guest" data-reveal>
                        <h3 class="gx-h3">Played it?</h3>
                        <p class="gx-muted">Sign in to rate it, write a review and hang it in your gallery.</p>
                        <div class="gx-form__actions">
                            <router-link to="/register" class="gx-btn gx-btn--solid">Open your gallery</router-link>
                            <router-link :to="enlaceAcceso" class="gx-btn gx-btn--line">Sign in</router-link>
                        </div>
                    </div>
                    <div v-else ref="formResena" class="gx-form" :class="{ 'is-disabled': formularioDeshabilitado }" data-reveal
                        @animationend.self="soltarLlamada">
                        <h3 class="gx-h3">{{ editingId ? 'Edit your review' : 'Write a review' }}</h3>
                        <div class="gx-rate" @mouseleave="formHover = 0">
                            <span class="gx-rate__label" id="gd-rate-label">Your rating</span>
                            <div ref="estrellas" class="gx-rate__stars" role="group" aria-labelledby="gd-rate-label">
                                <button v-for="n in 5" :key="n" type="button" class="gx-rate__star"
                                    :class="{ 'is-on': n <= (formHover || formRating), 'is-previa': formHover && formHover !== formRating }"
                                    @click="establecerCalificacionFormulario(n)" @mouseenter="formHover = n"
                                    :disabled="formularioDeshabilitado"
                                    :aria-label="`Rate ${n} of 5`"
                                    :aria-pressed="n <= formRating">
                                    <i aria-hidden="true" class="pi pi-star-fill"></i>
                                </button>
                            </div>
                            <span class="gx-rate__value">{{ (formHover || formRating) ? `${formHover || formRating} of 5` : 'Not rated' }}</span>
                        </div>
                        <label for="gd-review-text" class="sr-only">Your review</label>
                        <textarea id="gd-review-text" ref="textoResena" v-model="newComment" name="comment"
                            placeholder="What did you think of it?"
                            class="gx-textarea" maxlength="255" rows="4"
                            :disabled="formularioDeshabilitado"></textarea>
                        <div class="gx-form__foot">
                            <span class="gx-muted gx-tabular">{{ newComment?.length || 0 }} / 255</span>
                            <div class="gx-form__actions">
                                <button v-if="editingId" type="button" class="gx-btn gx-btn--line" @click="cancelarEdicionComentario()">
                                    Cancel
                                </button>
                                <button type="button" class="gx-btn gx-btn--solid"
                                    @click="editingId ? actualizarMiComentario() : publicarComentario()"
                                    :disabled="formularioDeshabilitado || !newComment?.trim() || !formRating">
                                    {{ editingId ? 'Update review' : 'Publish review' }}
                                </button>
                            </div>
                        </div>
                    </div>

                    <div class="gx-reviews__list">
                        <p v-if="comments.length === 0" class="gx-empty">No reviews yet.</p>

                        <TransitionGroup v-else tag="ul" name="gx-review" class="gx-review-list">
                            <li v-for="comment in comments" :key="comment.id_comment" class="gx-review"
                                :class="{ 'is-nueva': recienPublicada && data_user && comment.id_user === data_user.id_user, 'is-editando': editingId === comment.id_comment }">
                                <div class="gx-review__head">
                                    <span class="gx-review__who">
                                        <!-- sin cuenta el nombre no llega: el apodo firma la reseña -->
                                        <span class="gx-review__name">{{ comment.username || (comment.nickname ? '@' + comment.nickname : 'A player') }}</span>
                                        <span class="gx-muted">
                                            <template v-if="comment.has_gallery"><router-link :to="'/u/' + comment.nickname" class="gx-maker" :aria-label="'Gallery of @' + comment.nickname">{{ comment.username ? '@' + comment.nickname : 'See their gallery' }}</router-link> · </template>
                                            <template v-else-if="comment.nickname && comment.username">@{{ comment.nickname }} · </template>{{ formatearFecha(comment.date_of_comment) }}<template v-if="comment.date_of_update"> · edited {{ formatearFecha(comment.date_of_update) }}</template>
                                        </span>
                                    </span>
                                    <span v-if="comment.rating" class="gx-review__rating" role="img" :aria-label="`Rated ${comment.rating} of 5`">
                                        <i aria-hidden="true" class="pi pi-star-fill"></i>{{ comment.rating }}
                                    </span>
                                    <span class="gx-review__tools">
                                        <button v-if="data_user && comment.id_user === data_user.id_user" type="button" class="gx-icon-btn"
                                            @click="iniciarEdicionComentario(comment)" title="Edit review" aria-label="Edit review">
                                            <i aria-hidden="true" class="pi pi-pencil"></i>
                                        </button>
                                        <button v-if="data_user && (comment.id_user === data_user.id_user || data_user.role === 'admin')" type="button" class="gx-icon-btn gx-icon-btn--danger"
                                            @click="eliminarMiComentario(comment.id_comment)" title="Delete review" aria-label="Delete review">
                                            <i aria-hidden="true" class="pi pi-trash"></i>
                                        </button>
                                    </span>
                                </div>
                                <p class="gx-review__body">{{ comment.description }}</p>
                            </li>
                        </TransitionGroup>

                        <button v-if="hasMoreComments || loadingMore" type="button" class="gx-btn gx-btn--line gx-more"
                            @click="cargarMasComentarios" :disabled="loadingMore">
                            {{ loadingMore ? 'Loading…' : `Show more reviews (${totalComments - comments.length} left)` }}
                        </button>
                    </div>
                </div>
            </section>

            <!-- 6 · Mas de esta coleccion -->
            <section v-if="adiciones.length" class="gx-room" aria-labelledby="gd-dlc-title">
                <header class="gx-room__head" data-reveal>
                    <h2 id="gd-dlc-title" class="gx-h2">DLC and expansions <span class="gx-count">{{ adiciones.length }}</span></h2>
                </header>
                <ul class="gx-shelf" data-reveal-group>
                    <li v-for="dlc in adiciones" :key="dlc.id">
                        <router-link v-obra="dlc" :to="'/game/' + dlc.id" class="gx-shelf__item">
                            <span class="gx-shelf__art">
                                <GameImage v-if="dlc.imge_url" :src="dlc.imge_url" alt="" width="320" height="200" />
                                <i aria-hidden="true" v-else class="pi pi-image"></i>
                            </span>
                            <span class="gx-shelf__name">{{ dlc.name }}</span>
                            <span class="gx-muted">{{ formatearFecha(dlc.release_date) }}</span>
                        </router-link>
                    </li>
                </ul>
            </section>

            <!-- La saga como coleccion: en orden de salida, con lo que falta -->
            <section v-if="juegosSaga.length" class="gx-room" aria-labelledby="gd-series-title">
                <header class="gx-room__head">
                    <h2 id="gd-series-title" class="gx-h2">The series</h2>
                    <p class="gx-muted">In release order</p>
                </header>
                <ColeccionSaga :juego="game" :invitado="esInvitado" :saga="juegosSaga" :estados="sagaEstados"
                    :en-galeria="isFavorite" :estado-actual="gameStatus" @alternar="alternarFavoritoSaga" />
            </section>

            <!-- 7 · Parecidos: lo que comparte etiquetas con este juego -->
            <section v-if="parecidos.length" class="gx-room" aria-labelledby="gd-like-title">
                <header class="gx-room__head" data-reveal>
                    <h2 id="gd-like-title" class="gx-h2">More like this</h2>
                </header>
                <ul class="gx-shelf" data-reveal-group>
                    <li v-for="juego in parecidos" :key="juego.id">
                        <router-link v-obra="juego" :to="'/game/' + juego.id" class="gx-shelf__item">
                            <span class="gx-shelf__art">
                                <GameImage v-if="juego.imge_url" :src="juego.imge_url" alt="" width="320" height="200" />
                                <i aria-hidden="true" v-else class="pi pi-image"></i>
                            </span>
                            <span class="gx-shelf__name">{{ juego.name }}</span>
                            <span v-if="juego.shared && juego.shared.length" class="gx-muted">{{ juego.shared.join(' · ') }}</span>
                        </router-link>
                    </li>
                </ul>
            </section>

            <!-- Barra fija: lo que el jugador viene a hacer, siempre a mano -->
            <aside class="gx-bar" data-obra-encima="barra" data-tema-fijo :class="{ 'is-away': barraFuera }" aria-label="Your copy">
                <span class="gx-bar__name" aria-hidden="true">{{ game.name }}</span>

                <router-link v-if="esInvitado" :to="enlaceAcceso" class="gx-bar__btn">
                    <i aria-hidden="true" class="pi pi-heart"></i>
                    Sign in to collect it
                </router-link>
                <button v-else v-cuelga.boton="game.id" type="button" class="gx-bar__btn gx-bar__btn--add" :class="{ 'is-on': isFavorite }"
                    :disabled="favoriteLoading" :aria-pressed="isFavorite" @click="alternarFavorito">
                    <i aria-hidden="true" v-if="favoriteLoading" class="pi pi-spin pi-spinner"></i>
                    <i aria-hidden="true" v-else :class="isFavorite ? 'pi pi-heart-fill' : 'pi pi-heart'"></i>
                    <span class="gx-bar__label">{{ isFavorite ? 'In your gallery' : 'Add to your gallery' }}</span>
                </button>

                <div v-if="juegoYaSalio && isFavorite" class="gx-bar__status">
                    <button v-cuelga.estado="game.id" type="button" class="gx-bar__btn" aria-haspopup="menu" :aria-expanded="showStatusModal"
                        @click.stop="showStatusModal = !showStatusModal">
                        <StatusIcon v-if="gameStatus" :status="gameStatus" class="pi" />
                        <i v-else aria-hidden="true" class="pi pi-bookmark"></i>
                        {{ gameStatus ? STATUS_META[gameStatus]?.label : 'Set status' }}
                        <i aria-hidden="true" class="pi pi-chevron-up gx-bar__chev"></i>
                    </button>
                    <Transition name="gsd">
                        <div v-if="showStatusModal && game" class="gx-bar__menu">
                            <GameStatusDropdown :game-id="game.id" :current-status="gameStatus"
                                @close="showStatusModal = false" @update:status="manejarActualizacionEstado" />
                        </div>
                    </Transition>
                </div>
                <span v-else-if="isFavorite" class="gx-bar__hint">Status opens once it's out.</span>

                <a href="#gd-reviews" class="gx-bar__btn">
                    <i aria-hidden="true" class="pi pi-star"></i>
                    <template v-if="esInvitado">Reviews</template>
                    <span v-else-if="formRating && !editingId"><span class="gx-bar__largo">Your rating </span>{{ formRating }} of 5</span>
                    <template v-else>Rate it</template>
                </a>

                <router-link v-if="!esInvitado" :to="'/compare?a=' + game.id" class="gx-bar__btn gx-bar__btn--compare">
                    <i aria-hidden="true" class="pi pi-arrow-right-arrow-left"></i>
                    <span class="gx-bar__label">Compare</span>
                </router-link>
            </aside>
            </template>
        </article>
    </div>

    <VisorCapturas v-if="capturas.length" ref="visor" :key="$route.params.id" :obras="capturas" :origen="capturaColgada" @cambia="traerCaptura" />

    <!-- Aviso al salir a una tienda externa -->
    <Transition name="modal">
        <div v-if="externalLink.open" class="ext-modal-overlay cw-scope" @click.self="cancelarEnlaceExterno"
            @keydown.esc="cancelarEnlaceExterno">
            <div class="ext-modal" role="dialog" aria-modal="true" aria-labelledby="ext-modal-title" aria-describedby="ext-modal-body">
                <h2 id="ext-modal-title" class="ext-modal__title">Leaving Game Rank</h2>
                <p id="ext-modal-body" class="ext-modal__body">
                    You're about to open <strong>{{ externalLink.storeName }}</strong>, an external site Game Rank
                    doesn't control.
                </p>
                <div class="ext-modal__actions">
                    <button ref="extCancel" type="button" class="ext-modal__btn ext-modal__btn--cancel" @click="cancelarEnlaceExterno">
                        Stay here
                    </button>
                    <button type="button" class="ext-modal__btn ext-modal__btn--confirm" @click="confirmarEnlaceExterno">
                        Open {{ externalLink.storeName }}
                    </button>
                </div>
            </div>
        </div>
    </Transition>
</template>

<script>
import jsDetalles from "./script_GameDetail.js";
import { montarExposicion } from "./exposicion.js";
import { prepararEntradas } from '../../utils/entradas.js';
import Skeleton from '../Skeleton/Skeleton.vue';
import GameImage from '../Image/GameImage.vue';
import ArteObra from './ArteObra.vue';
import GameStatusDropdown from '../Cards/GameStatusDropdown.vue';
import StatusIcon from '../CardWorld/StatusIcon.vue';
import SalaJugadores from './SalaJugadores.vue';
import ColeccionSaga from './ColeccionSaga.vue';
import VisorCapturas from './VisorCapturas.vue';

export default {
    name: 'GameDetail',
    components: { Skeleton, GameImage, ArteObra, GameStatusDropdown, StatusIcon, SalaJugadores, ColeccionSaga, VisorCapturas },
    mixins: [jsDetalles],

    data() {
        return {
            descripcionAbierta: false,
            barraFuera: false,
            cambiosSalaJugadores: 0
        };
    },

    computed: {
        // Las descripciones de RAWG pueden ser muy largas (a veces incluyen
        // una segunda version en otro idioma): por encima de ~700 caracteres
        // se recortan y se ofrece leer el resto
        descripcionLarga() {
            var texto = (this.descripcionSanitizada || '').replace(/<[^>]+>/g, '');
            return texto.length > 700;
        },

        generos() {
            if (!this.game || !this.game.genres || !this.game.genres.length) return '';
            return this.game.genres.map(function (g) { return g.name; }).join(', ');
        },

        desarrolladores() {
            if (!this.game || !this.game.developers || !this.game.developers.length) return '';
            return this.game.developers.map(function (d) { return d.name; }).join(', ');
        },

        hayDatosDeJugadores() {
            var g = this.game;
            if (!g) return false;
            var requisitos = g.pc_requirements && ((g.pc_requirements.minimum || []).length || (g.pc_requirements.recommended || []).length);
            return Boolean(g.verdict || g.players || g.playtime || requisitos);
        },

        // la editora solo se nombra si no es el mismo estudio
        editoras() {
            if (!this.game || !this.game.publishers || !this.game.publishers.length) return '';
            var texto = this.game.publishers.map(function (p) { return p.name; }).join(', ');
            return texto.toLowerCase() === this.desarrolladores.toLowerCase() ? '' : texto;
        },

        enlacesDelJuego() {
            if (!this.game) return [];
            var enlaces = [];
            if (this.game.website) {
                enlaces.push({ url: this.game.website, label: 'Official site', destino: 'the official site' });
            }
            if (this.game.reddit_url) {
                var sub = this.game.reddit_url.match(/reddit\.com\/(r\/[^/?#]+)/i);
                var nombre = sub ? sub[1] : 'Reddit';
                enlaces.push({ url: this.game.reddit_url, label: nombre, destino: nombre });
            }
            return enlaces;
        },

        faseExposicion() {
            return (this.game ? this.game.id : '') + '|' + this.loading;
        },

        // cualquier cambio de altura por datos que llegan tarde obliga a
        // recalcular los puntos de la exposicion
        alturaCambiante() {
            return [this.logros.length, this.comments.length, this.adiciones.length,
                this.juegosSaga.length, this.descripcionAbierta, this.cambiosSalaJugadores].join('-');
        }
    },

    watch: {
        loading(cargando) {
            if (cargando) this.desmontarExposicion();
        },

        // la entrada se monta con la obra y el resto cuando llegan los datos
        faseExposicion() {
            this.$nextTick(this.prepararExposicion);
        },

        // llegan aparte; los raros brillan cuando el scroll llega a ellos
        async logros(lista) {
            if (this._brillos) this._brillos.disconnect();
            this._brillos = null;
            if (!lista.length) return;
            await this.$nextTick();
            this._brillos = prepararEntradas(this.$refs.expo, '.gx-ach__item--rareza-raro');
        },

        alturaCambiante() {
            var self = this;
            clearTimeout(this._refresco);
            this._refresco = setTimeout(function () {
                if (self._expo) self._expo.refrescar();
            }, 120);
        },

        // el aviso de enlace externo toma el foco y lo devuelve al cerrarse
        'externalLink.open'(abierto) {
            var self = this;
            if (abierto) {
                this._focoPrevio = document.activeElement;
                this.$nextTick(function () {
                    if (self.$refs.extCancel) self.$refs.extCancel.focus();
                });
            } else if (this._focoPrevio && this._focoPrevio.focus) {
                this._focoPrevio.focus();
            }
        }
    },

    mounted() {
        this.$nextTick(this.prepararExposicion);
        this.vigilarPie();
    },

    beforeUnmount() {
        clearTimeout(this._refresco);
        this.desmontarExposicion();
        if (this._brillos) this._brillos.disconnect();
        if (this._pie) this._pie.disconnect();
    },

    methods: {
        unirDatos(...partes) {
            return partes.filter(Boolean).join(' · ');
        },

        anioDe(fecha) {
            return fecha ? String(fecha).slice(0, 4) : '';
        },

        prepararExposicion() {
            var raiz = this.$refs.expo;
            if (this._expo && this._expoRaiz !== raiz) this.desmontarExposicion();
            if (!raiz) return;
            if (!this._expo) {
                this._expo = montarExposicion(raiz);
                this._expoRaiz = raiz;
            }
            if (!this.loading) this._expo.completar();
        },

        // la barra fija se retira cuando asoma el pie de pagina para no taparlo
        vigilarPie() {
            var pie = document.querySelector('.sh-foot');
            if (!pie || !('IntersectionObserver' in window)) return;
            this._pie = new IntersectionObserver((entradas) => {
                this.barraFuera = entradas[0].isIntersecting;
            });
            this._pie.observe(pie);
        },

        desmontarExposicion() {
            if (this._expo) {
                this._expo.desmontar();
                this._expo = null;
            }
        }
    }
};
</script>

<style scoped src="./styles_GameDetail.css"></style>
