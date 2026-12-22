import { obtenerDetalleDeJuego, obtenerSagaDelJuego, obtenerAdiccionesJuego, obtenerLogrosJuego } from '../../services/gameDetail';
import { obtenerParecidos } from '../../services/recomendaciones';
import { obtenerComentariosDelJuego, crearComentario, eliminarComentario, actualizarComentario, obtenerPromedioDeCalificacion } from '../../services/comment_services';
import { agregarAFavoritos, quitarDeFavoritos, consultarSiEsFavorito, obtenerEstadoDeJuego, obtenerListaDeFavoritos } from '../../services/favorites_area';
import { estadoAutenticacion } from '../../store/autenticacion';
import { notificaciones } from '../../store/notificaciones';
import { confirmacion } from '../../store/confirmacion';
import { formatearFechaCorta } from '../../utils/formatoFecha.js';
import { claseMetacritic } from '../../utils/metacritic.js';
import { STATUS_META } from '../../utils/statusMeta.js';
import DOMPurify from 'dompurify';
import { mensajeDeError } from '../../utils/mensajeError.js';
import { encenderEstrellas } from '../../utils/estrellas.js';
import { avanceDe, esperarVuelo } from '../../utils/viajeObra.js';
import { traerPieza } from './exposicion.js';
import { t, idioma } from '../../i18n';
import { descifrarCambio } from '../../i18n/transicion.js';


export default {
    name: 'GameDetail',

    data() {
        return {
            // desde una lista ya se sabe lo justo para colgar la obra
            game: avanceDe(this.$route.params.id),
            screenshots: [],
            loading: true,
            activeShot: 0,
            errorMessage: '',
            comments: [],
            totalComments: 0,
            hasMoreComments: false,
            loadingMore: false,
            newComment: '',
            editingId: null,
            editDescription: '',
            isFavorite: false,
            favoriteLoading: false,
            // id -> estado de los juegos de la saga que estan en la galeria
            sagaEstados: new Map(),
            formRating: 0,
            formHover: 0,
            // la reseña que acaba de entrar en la lista
            recienPublicada: false,
            communityAvg: 0,
            gameStatus: null,
            showStatusModal: false,
            STATUS_META: STATUS_META,
            juegosSaga: [],
            parecidos: [],
            adiciones: [],
            logros: [],
            externalLink: {
                open: false,
                url: '',
                storeName: ''
            }
        };
    },

    computed: {

        data_user() {
            return estadoAutenticacion.usuario;
        },

        // la ficha se ve sin cuenta; mientras se recupera la sesion no se
        // trata a nadie de invitado
        esInvitado() {
            return !estadoAutenticacion.cargando && !estadoAutenticacion.usuario;
        },

        enlaceAcceso() {
            return { path: '/login', query: { redirect: this.$route.fullPath } };
        },

        // Limpiamos el HTML de la descripcion con DOMPurify antes de meterlo
        // con v-html, asi cortamos cualquier intento de XSS
        descripcionSanitizada() {
            var html = '';
            if (this.game && this.game.description) {
                html = this.game.description;
            }
            return DOMPurify.sanitize(html);
        },

        // No tiene sentido dejar marcar como "jugando" un juego que aun no salio
        juegoYaSalio() {
            if (!this.game || !this.game.release_date) {
                return false;
            }
            // Como las fechas vienen en ISO YYYY-MM-DD podemos comparar
            // strings directamente, el orden alfabetico coincide con el cronologico
            var hoy = new Date();
            var anio = hoy.getFullYear();
            var mes = hoy.getMonth() + 1;
            var dia = hoy.getDate();

            var mesTexto = '';
            if (mes < 10) {
                mesTexto = '0' + mes;
            } else {
                mesTexto = '' + mes;
            }

            var diaTexto = '';
            if (dia < 10) {
                diaTexto = '0' + dia;
            } else {
                diaTexto = '' + dia;
            }

            var hoyIso = anio + '-' + mesTexto + '-' + diaTexto;
            return this.game.release_date <= hoyIso;
        },

        hasOwnComment() {
            if (!this.data_user) {
                return false;
            }
            for (var i = 0; i < this.comments.length; i++) {
                if (this.comments[i].id_user === this.data_user.id_user) {
                    return true;
                }
            }
            return false;
        },

        formularioDeshabilitado() {
            if (this.hasOwnComment && !this.editingId) {
                return true;
            }
            return false;
        },

        idiomaActual() {
            return idioma.actual;
        },

        logrosTraducidos() {
            return this.logros.some(function (l) { return l.translated; });
        },

        // Mezclamos trailers y capturas en una sola lista para que la
        // galeria pueda iterar como si fueran lo mismo
        mediaItems() {

            var resultado = [];

            if (this.game && this.game.movies) {
                for (var i = 0; i < this.game.movies.length; i++) {
                    var m = this.game.movies[i];
                    resultado.push({
                        type: 'video',
                        url: m.trailer_url,
                        name: m.name,
                        preview: m.preview
                    });
                }
            }

            if (this.game && this.game.screenshots) {
                for (var j = 0; j < this.game.screenshots.length; j++) {
                    var s = this.game.screenshots[j];
                    resultado.push({
                        type: 'image',
                        url: s.image,
                        alt: t('ficha.medios.capturaDe', { nombre: this.game.name, n: j + 1 })
                    });
                }
            }

            return resultado;
        },

        // lo que se puede ampliar: los trailers ya tienen su pantalla completa
        capturas() {
            return this.mediaItems.filter(function (m) { return m.type === 'image'; });
        }
    },

    async mounted() {
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });

        await this.cargarDetalleDelJuego();
        await this.cargarComentarios();
        await this.cargarPromedioDeComunidad();
        await this.comprobarSiEsFavorito();
        await this.cargarEstadoDelJuego();

        var self = this;
        this.cargarSagaDelJuego().then(function() {
            self.cargarFavoritosDeSaga();
        });
        this.cargarAdiciones();
        this.cargarLogros();
        this.cargarParecidos();
    },

    watch: {

        idiomaActual() {
            this.actualizarTextos();
        },

        // Al ir de /game/1 a /game/2 Vue no destruye el componente, asi que
        // hay que recargar todo a mano y resetear primero para no mostrar
        // los datos del juego anterior mientras llega la peticion
        '$route.params.id'(nuevoId, viejoId) {

            if (!nuevoId || nuevoId === viejoId) {
                return;
            }

            window.scrollTo({ top: 0, left: 0, behavior: 'auto' });

            this.formRating = 0;
            this.formHover = 0;
            this.editingId = null;
            this.newComment = '';
            this.gameStatus = null;
            this.showStatusModal = false;
            this.juegosSaga = [];
            this.sagaEstados = new Map();
            this.parecidos = [];
            this.adiciones = [];
            this.logros = [];
            this.comments = [];
            this.totalComments = 0;
            this.hasMoreComments = false;

            this.cargarFicha(nuevoId);
        }
    },

    methods: {
        claseMetacritic,

        capturaColgada(i) {
            return document.querySelectorAll('.gx-piece__ver img')[i] || null;
        },

        traerCaptura(i) {
            var img = this.capturaColgada(i);
            if (img) traerPieza(img.closest('.gx-piece'));
        },


        // el juego y despues cada sala, sin que una espere a otra
        async cargarFicha(id) {
            await this.cargarDetalleDelJuego(id);
            var self = this;
            this.cargarComentarios();
            this.cargarPromedioDeComunidad();
            this.comprobarSiEsFavorito();
            this.cargarEstadoDelJuego();
            this.cargarSagaDelJuego(id).then(function () {
                self.cargarFavoritosDeSaga();
            });
            this.cargarAdiciones(id);
            this.cargarLogros(id);
            this.cargarParecidos(id);
        },

        reintentar() {
            this.errorMessage = '';
            this.cargarFicha(this.$route.params.id);
        },

        async cargarDetalleDelJuego(id) {

            var gameId = id;
            if (!gameId) {
                gameId = this.$route.params.id;
            }

            try {
                this.loading = true;
                this.game = avanceDe(gameId);
                var pedido = idioma.actual;
                var detalle = await obtenerDetalleDeJuego(gameId, pedido);
                await esperarVuelo();
                if (this.$route.params.id !== String(gameId)) {
                    return;
                }
                this.game = detalle;
                // el idioma cambio mientras cargaba
                if (pedido !== idioma.actual) {
                    this.actualizarTextos();
                }

            } catch (error) {
                console.error('Error al cargar el detalle del juego:', error);
                this.game = null;
                this.errorMessage = t('ficha.error.carga');

            } finally {
                // si mientras tanto se ha abierto otro juego, sigue cargando
                if (!this.$route.params.id || this.$route.params.id === String(gameId)) {
                    this.loading = false;
                }
            }
        },

        // la descripcion y los logros llegan traducidos del servidor: al
        // cambiar de idioma se piden otra vez y se descifran al llegar, sin
        // recargar la ficha
        async actualizarTextos() {
            var gameId = this.$route.params.id;
            var pedido = idioma.actual;
            if (!gameId || !this.game || this.loading) {
                return;
            }

            var detalle;
            var logros;
            try {
                [detalle, logros] = await Promise.all([
                    obtenerDetalleDeJuego(gameId, pedido),
                    obtenerLogrosJuego(gameId, pedido)
                ]);
            } catch (error) {
                return;
            }

            if (pedido !== idioma.actual || gameId !== this.$route.params.id || !this.game) {
                return;
            }

            var self = this;
            descifrarCambio(function () {
                self.game.description = detalle.description;
                self.game.translated = detalle.translated;
                // uno a uno: cambiar la lista entera repetiria su entrada
                self.logros.forEach(function (logro) {
                    var nuevo = logros.find(function (l) { return l.id === logro.id; });
                    if (nuevo) {
                        logro.name = nuevo.name;
                        logro.description = nuevo.description;
                        logro.translated = nuevo.translated;
                    }
                });
            });
        },

        mediaAnterior() {

            var total = this.game.screenshots.length;
            if (this.game.movies != null) {
                total = total + this.game.movies.length;
            }

            this.activeShot = (this.activeShot - 1 + total) % total;
        },

        mediaSiguiente() {

            var total = this.game.screenshots.length;
            if (this.game.movies != null) {
                total = total + this.game.movies.length;
            }

            this.activeShot = (this.activeShot + 1) % total;
        },

        async cargarComentarios() {

            try {
                var gameId = this.$route.params.id;
                var data = await obtenerComentariosDelJuego(gameId, 10, 0);
                this.comments = data.comments;
                this.totalComments = data.total;
                this.hasMoreComments = data.has_more;
                this.sincronizarCalificacionDeMisComentarios();

            } catch (error) {
                console.error('Error al cargar comentarios:', error);
                this.comments = [];
                this.totalComments = 0;
                this.hasMoreComments = false;
            }
        },

        async cargarMasComentarios() {

            if (this.loadingMore || !this.hasMoreComments) {
                return;
            }

            try {
                this.loadingMore = true;
                var gameId = this.$route.params.id;
                var data = await obtenerComentariosDelJuego(gameId, 5, this.comments.length);

                for (var i = 0; i < data.comments.length; i++) {
                    this.comments.push(data.comments[i]);
                }
                this.hasMoreComments = data.has_more;

            } catch (error) {
                console.error('Error al cargar mas comentarios:', error);

            } finally {
                this.loadingMore = false;
            }
        },

        async cargarPromedioDeComunidad() {

            try {
                var gameId = this.$route.params.id;
                var data = await obtenerPromedioDeCalificacion(gameId);

                if (data && data.avg_rating !== undefined && data.avg_rating !== null) {
                    this.communityAvg = data.avg_rating;
                } else {
                    this.communityAvg = 0;
                }

            } catch (error) {
                console.error('Error al cargar la media de la comunidad:', error);
                this.communityAvg = 0;
            }
        },

        // Si el usuario ya comento ponemos su nota en el form para que la
        // vea, pero no lo hacemos si esta editando para no pisarle el valor
        sincronizarCalificacionDeMisComentarios() {

            if (!this.data_user || this.editingId) {
                return;
            }

            for (var i = 0; i < this.comments.length; i++) {
                var c = this.comments[i];
                if (c.id_user === this.data_user.id_user && c.rating) {
                    this.formRating = c.rating;
                    return;
                }
            }
        },

        establecerCalificacionFormulario(valor) {
            encenderEstrellas(this.$refs.estrellas, this.formRating, valor);
            this.formRating = valor;
        },

        async publicarComentario() {

            if (!this.newComment || !this.newComment.trim()) {
                notificaciones.warning(t('ficha.aviso.escribe'), {
                    title: t('ficha.aviso.escribeTitulo')
                });
                return;
            }

            if (this.newComment.length > 255) {
                notificaciones.warning(t('ficha.aviso.largo'), {
                    title: t('ficha.aviso.largoTitulo')
                });
                return;
            }

            if (!this.formRating) {
                notificaciones.warning(t('ficha.aviso.nota'), {
                    title: t('ficha.aviso.notaTitulo')
                });
                return;
            }

            if (this.formRating < 0 || this.formRating > 5) {
                notificaciones.warning(t('ficha.aviso.notaInvalida'), {
                    title: t('ficha.aviso.notaInvalidaTitulo')
                });
                return;
            }

            try {
                var gameId = this.$route.params.id;
                await crearComentario(gameId, this.newComment, this.formRating);

                this.newComment = '';
                this.formHover = 0;
                this.recienPublicada = true;

                // la nota se queda puesta: es la de la reseña que ya se ve
                await this.cargarComentarios();
                if (!this.hasOwnComment) this.formRating = 0;
                setTimeout(() => { this.recienPublicada = false; }, 1600);
                await this.cargarPromedioDeComunidad();

                notificaciones.success(t('ficha.aviso.publicada'), { title: t('ficha.aviso.publicadaTitulo') });

            } catch (error) {
                console.error('Error al agregar comentario:', error);

                var mensajeError = mensajeDeError(error, t('ficha.aviso.noPublicada'));

                notificaciones.error(mensajeError, {
                    title: t('ficha.aviso.noPublicadaTitulo')
                });
            }
        },

        iniciarEdicionComentario(comment) {
            this.editingId = comment.id_comment;
            this.newComment = comment.description;
            if (comment.rating) {
                this.formRating = comment.rating;
            }
            this.$nextTick(this.llevarAlFormulario);
        },

        // En el movil el formulario queda encima de la lista, fuera de la vista:
        // se baja hasta el, el foco pasa al texto y una linea de laton lo marca
        llevarAlFormulario() {
            var form = this.$refs.formResena;
            var texto = this.$refs.textoResena;
            if (!form) return;
            var reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            var cabecera = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sh-head')) || 72;
            var caja = form.getBoundingClientRect();
            var fuera = caja.top < cabecera || caja.bottom > window.innerHeight;
            if (fuera) {
                window.scrollTo({ top: window.scrollY + caja.top - cabecera - 24, behavior: reducir ? 'auto' : 'smooth' });
            }
            if (texto) {
                texto.focus({ preventScroll: true });
                texto.setSelectionRange(texto.value.length, texto.value.length);
            }
            if (reducir) return;
            form.classList.remove('is-llamada');
            void form.offsetWidth;
            form.style.setProperty('--llamada-espera', fuera ? '240ms' : '0ms');
            form.classList.add('is-llamada');
        },

        soltarLlamada(e) {
            if (e.animationName && e.animationName.indexOf('gx-llamada') !== -1) {
                this.$refs.formResena.classList.remove('is-llamada');
            }
        },

        cancelarEdicionComentario() {
            this.editingId = null;
            this.newComment = '';
            this.formHover = 0;
            this.sincronizarCalificacionDeMisComentarios();
        },

        async actualizarMiComentario() {

            if (!this.newComment || !this.newComment.trim()) {
                notificaciones.warning(t('ficha.aviso.escribe'), {
                    title: t('ficha.aviso.escribeTitulo')
                });
                return;
            }

            if (this.newComment.length > 255) {
                notificaciones.warning(t('ficha.aviso.largo'), {
                    title: t('ficha.aviso.largoTitulo')
                });
                return;
            }

            if (!this.formRating) {
                notificaciones.warning(t('ficha.aviso.notaEditar'), {
                    title: t('ficha.aviso.notaTitulo')
                });
                return;
            }

            if (this.formRating < 0 || this.formRating > 5) {
                notificaciones.warning(t('ficha.aviso.notaInvalida'), {
                    title: t('ficha.aviso.notaInvalidaTitulo')
                });
                return;
            }

            try {
                var gameId = this.$route.params.id;
                await actualizarComentario(this.editingId, this.newComment, this.formRating);

                this.editingId = null;
                this.newComment = '';
                this.formHover = 0;

                await this.cargarComentarios();
                if (!this.hasOwnComment) this.formRating = 0;
                await this.cargarPromedioDeComunidad();

                notificaciones.success(t('ficha.aviso.actualizada'), { title: t('ficha.aviso.actualizadaTitulo') });

            } catch (error) {
                console.log("Error al actualizar el comentario");

                var mensajeError = mensajeDeError(error, t('ficha.aviso.noActualizada'));

                notificaciones.error(mensajeError, {
                    title: t('ficha.aviso.noActualizadaTitulo')
                });
            }
        },

        // Al borrar el comentario tambien quitamos la calificacion para
        // que no quede una nota suelta sin texto asociado
        async eliminarMiComentario(id_comment) {

            var confirmado = await confirmacion.pedir({
                title: t('ficha.aviso.borrarTitulo'),
                message: t('ficha.aviso.borrarTexto'),
                confirmLabel: t('ficha.aviso.borrarBoton')
            });
            if (!confirmado) {
                return;
            }

            try {
                await eliminarComentario(id_comment);

                this.formRating = 0;
                this.formHover = 0;

                var nuevaLista = [];
                for (var i = 0; i < this.comments.length; i++) {
                    if (this.comments[i].id_comment !== id_comment) {
                        nuevaLista.push(this.comments[i]);
                    }
                }
                this.comments = nuevaLista;

                await this.cargarComentarios();
                await this.cargarPromedioDeComunidad();

                notificaciones.success(t('ficha.aviso.borrada'), { title: t('ficha.aviso.borradaTitulo') });

            } catch (error) {
                console.error("Error al eliminar el comentario:", error);
                notificaciones.error(t('ficha.aviso.noBorrada'), {
                    title: t('ficha.aviso.noBorradaTitulo')
                });
            }
        },

        volver() {
            // al catalogo se vuelve donde se dejo: misma pagina, filtros y scroll
            var anterior = window.history.state && window.history.state.back;
            if (!this.esInvitado && /^\/content\/overview(\?|$)/.test(anterior || '')) {
                this.$router.back();
                return;
            }
            this.$router.push(this.esInvitado ? '/' : '/content/overview');
        },

        async cargarEstadoDelJuego() {

            if (!estadoAutenticacion.usuario || !this.game || !this.game.id) {
                this.gameStatus = null;
                return;
            }

            try {
                var data = await obtenerEstadoDeJuego(this.game.id);

                if (data && data.status && data.status.status) {
                    this.gameStatus = data.status.status;
                } else {
                    this.gameStatus = null;
                }

            } catch (error) {
                this.gameStatus = null;
            }
        },

        manejarActualizacionEstado(datos) {
            this.gameStatus = datos.status;
        },

        async comprobarSiEsFavorito() {

            if (!estadoAutenticacion.usuario || !this.game || !this.game.id) {
                this.isFavorite = false;
                return;
            }

            try {
                var data = await consultarSiEsFavorito(this.game.id);
                if (data && data.is_favorite) {
                    this.isFavorite = true;
                } else {
                    this.isFavorite = false;
                }

            } catch (error) {
                console.error('Error verificando favorito:', error);
                this.isFavorite = false;
            }
        },

        async alternarFavorito() {

            if (!estadoAutenticacion.usuario) {
                notificaciones.info(t('ficha.aviso.entra'), {
                    title: t('ficha.aviso.entraTitulo')
                });
                return;
            }

            if (this.favoriteLoading || !this.game || !this.game.id) {
                return;
            }

            this.favoriteLoading = true;

            try {
                if (this.isFavorite) {
                    await quitarDeFavoritos(this.game.id);
                    this.isFavorite = false;
                    this.gameStatus = null;
                    this.showStatusModal = false;
                    notificaciones.success(t('catalogo.aviso.quitado'), { title: t('catalogo.aviso.quitadoTitulo') });
                } else {
                    await agregarAFavoritos(this.game.id);
                    this.isFavorite = true;
                    notificaciones.success(t('catalogo.aviso.anadido'), { title: t('catalogo.aviso.anadidoTitulo') });
                }

            } catch (error) {
                console.error('Error al cambiar favorito:', error);
                notificaciones.error(t('ficha.aviso.galeriaError'), {
                    title: t('ficha.aviso.galeriaErrorTitulo')
                });

            } finally {
                this.favoriteLoading = false;
            }
        },

        formatearFecha(valor) {

            if (!valor) {
                return t('ficha.noDisponible');
            }

            return formatearFechaCorta(valor);
        },

        async cargarAdiciones(id) {
            try {
                var gameId = id;
                if (!gameId) {
                    gameId = this.$route.params.id;
                }
                this.adiciones = await obtenerAdiccionesJuego(gameId);
            } catch (error) {
                this.adiciones = [];
            }
        },

        // juegos con las mismas etiquetas que este, sin la saga ni lo que ya
        // esta en la galeria (lo filtra el backend)
        async cargarParecidos(id) {
            var gameId = id || this.$route.params.id;
            var lista = await obtenerParecidos(gameId);
            // si mientras tanto se ha ido a otro juego, la respuesta ya no vale
            if (String(gameId) === String(this.$route.params.id)) {
                this.parecidos = lista;
            }
        },

        async cargarLogros(id) {
            try {
                var gameId = id;
                if (!gameId) {
                    gameId = this.$route.params.id;
                }
                var pedido = idioma.actual;
                var logros = await obtenerLogrosJuego(gameId, pedido);
                if (pedido !== idioma.actual) {
                    return this.cargarLogros(id);
                }
                this.logros = logros;
            } catch (error) {
                this.logros = [];
            }
        },

        async cargarSagaDelJuego(id) {
            try {
                var gameId = id;
                if (!gameId) {
                    gameId = this.$route.params.id;
                }
                this.juegosSaga = await obtenerSagaDelJuego(gameId);
            } catch (error) {
                this.juegosSaga = [];
            }
        },

        async cargarFavoritosDeSaga() {
            if (!estadoAutenticacion.usuario || !this.juegosSaga.length) {
                return;
            }
            // una sola peticion con toda la galeria (y su estado), en vez de
            // preguntar juego a juego
            var estados = new Map();
            try {
                var datos = await obtenerListaDeFavoritos();
                var enSaga = new Set(this.juegosSaga.map(function (j) { return j.id; }));
                ((datos && datos.favorites) || []).forEach(function (juego) {
                    if (enSaga.has(juego.id)) estados.set(juego.id, juego.status || null);
                });
            } catch (e) {}
            this.sagaEstados = estados;
        },

        async alternarFavoritoSaga(gameId) {
            if (!estadoAutenticacion.usuario) {
                notificaciones.info(t('ficha.aviso.entra'), { title: t('ficha.aviso.entraTitulo') });
                return;
            }

            var eraFavorito = this.sagaEstados.has(gameId);
            try {
                if (eraFavorito) {
                    await quitarDeFavoritos(gameId);
                    this.sagaEstados.delete(gameId);
                    notificaciones.success(t('catalogo.aviso.quitado'), { title: t('catalogo.aviso.quitadoTitulo') });
                } else {
                    await agregarAFavoritos(gameId);
                    this.sagaEstados.set(gameId, null);
                    notificaciones.success(t('catalogo.aviso.anadido'), { title: t('catalogo.aviso.anadidoTitulo') });
                }
            } catch (error) {
                var mensaje = t('catalogo.aviso.noAnadido');
                if (eraFavorito) {
                    mensaje = t('catalogo.aviso.noQuitado');
                }
                notificaciones.error(mensaje, { title: t('catalogo.aviso.errorTitulo') });
            }
        },

        irAlJuego(gameId) {
            this.$router.push('/game/' + gameId);
        },

        logroRareza(percent) {
            if (percent === null || percent === undefined) {
                return 'rareza-comun';
            }
            if (percent < 10) {
                return 'rareza-raro';
            }
            if (percent < 40) {
                return 'rareza-infrecuente';
            }
            return 'rareza-comun';
        },


        // Antes de abrir un enlace externo mostramos un modal para que el
        // usuario sepa que va a salir de la app a un sitio que no controlamos
        abrirEnlaceExterno(url, storeName) {
            this.externalLink.url = url;
            this.externalLink.storeName = storeName;
            this.externalLink.open = true;
        },

        confirmarEnlaceExterno() {
            window.open(this.externalLink.url, '_blank', 'noopener,noreferrer');
            this.externalLink.open = false;
        },

        cancelarEnlaceExterno() {
            this.externalLink.open = false;
        },

        obtenerIconoDeTienda(slug) {

            var iconos = {
                'steam': 'pi-globe',
                'playstation-store': 'pi-mobile',
                'xbox-store': 'pi-microsoft',
                'xbox360': 'pi-microsoft',
                'epic-games': 'pi-bolt',
                'gog': 'pi-star',
                'apple-appstore': 'pi-apple',
                'google-play': 'pi-android',
                'itch': 'pi-heart',
                'nintendo': 'pi-desktop',
                'humble-store': 'pi-gift'
            };

            if (iconos[slug]) {
                return iconos[slug];
            }
            return 'pi-shopping-cart';
        }
    }
};
