import { obtenerJuegosFiltrados } from "../../services/catalog_filters";
import { obtenerJuegosDelCatalogo } from "../../services/resume_cards";
import { agregarAFavoritos, consultarSiEsFavorito, quitarDeFavoritos } from "../../services/favorites_area";
import { seEstaColgando } from "../../utils/colgar.js";
import { cortarEntradas, medirHuecos, soltarHueco } from "../../utils/mudanza.js";
import { listarEstadosDeJuego } from "../../services/user_game_status";
import { notificaciones } from "../../store/notificaciones";
import { estadoAutenticacion } from "../../store/autenticacion";
import { STATUS_META } from "../../utils/statusMeta.js";
import { claseMetacritic } from "../../utils/metacritic.js";
import { formatearFechaCorta } from "../../utils/formatoFecha.js";
import { guardarCatalogo, leerCatalogo } from "../../utils/recuerdoCatalogo.js";

const POR_PAGINA = 20;


export default {
    name: "contenido",

    data() {
        return {
            games: [],
            favorites: new Set(),
            statuses: new Map(),
            game_name: null,
            currentPage: 1,
            totalCount: 0,
            loading: false,
            // al volver de una ficha la pared ya estaba montada: no entra
            aparece: true,
            STATUS_META,
            // "grid" (album de cartas) o "checklist" (tabla del set); vive
            // en la URL (?view=checklist) para poder compartirlo
            vista: 'grid',
            // en movil la barra de filtros se despliega como cajon
            filtrosAbiertos: false,
            // id del juego cuyo menu de estado esta abierto en la checklist
            menuEstadoAbierto: null,
            filters: {
                ordering: '',
                genres: [],
                platforms: [],
                dateFrom: '',
                dateTo: ''
            }
        };
    },

    computed: {

        sinObras() {
            return this.loading && this.games.length === 0;
        },

        titulo() {
            if (this.game_name) {
                return 'Results for "' + this.game_name + '"';
            }
            return 'Catalog';
        },

        etiquetaOrden() {
            var nombres = {
                '': 'relevance',
                '-rating': 'top rated',
                '-metacritic': 'Metacritic, high to low',
                'metacritic': 'Metacritic, low to high',
                '-released': 'newest',
                'released': 'oldest',
                'name': 'name, A to Z',
                '-name': 'name, Z to A',
                '-added': 'popularity'
            };
            var etiqueta = nombres[this.filters.ordering];
            return etiqueta || 'relevance';
        },

        textoTotal() {
            if (!this.totalCount) {
                return 'No games';
            }
            var total = Number(this.totalCount).toLocaleString('en');
            return total + (this.totalCount === 1 ? ' game' : ' games');
        },

        tieneFiltrosActivos() {
            var f = this.filters;
            if (f.genres.length > 0) {
                return true;
            }
            if (f.platforms.length > 0) {
                return true;
            }
            if (f.dateFrom !== '' || f.dateTo !== '') {
                return true;
            }
            return false;
        },

        cantidadFiltrosActivos() {
            var total = 0;
            var f = this.filters;

            total = total + f.genres.length;
            total = total + f.platforms.length;
            // El rango de fechas cuenta como uno, no como dos
            if (f.dateFrom || f.dateTo) {
                total = total + 1;
            }
            return total;
        },

        // Usa el endpoint de filtros si hay filtros, busqueda o un orden
        // distinto del de por defecto (el orden no cuenta como filtro)
        estaFiltrando() {
            if (this.tieneFiltrosActivos || this.filters.ordering) {
                return true;
            }
            if (this.game_name) {
                return true;
            }
            return false;
        },

        // Tope de 500 paginas porque RAWG corta ahi aunque el count diga mas,
        // si dejamos pasar paginas mas altas saldria lista vacia
        totalPaginas() {
            if (!this.totalCount) {
                return 0;
            }
            var calculado = Math.ceil(this.totalCount / POR_PAGINA);
            if (calculado > 500) {
                return 500;
            }
            return calculado;
        }
    },

    created() {

        if (this.$route.query.q) {
            this.game_name = this.$route.query.q;
        }
        if (this.$route.query.view === 'checklist') {
            this.vista = 'checklist';
        }
        this.filters = this.filtrosDesdeUrl(this.$route.query);

        var paginaInicial = parseInt(this.$route.query.page);
        if (!paginaInicial || isNaN(paginaInicial)) {
            paginaInicial = 1;
        }
        if (paginaInicial > 500) {
            paginaInicial = 500;
        }

        this.currentPage = paginaInicial;

        // al volver de una ficha la pared sigue como estaba, ya en el primer
        // pintado: asi el scroll y la obra que regresa encuentran su sitio
        var recuerdo = leerCatalogo(this.$route.query);
        if (recuerdo) {
            Object.assign(this, recuerdo);
            this._recordada = true;
            this.aparece = false;
        }
    },

    async mounted() {
        if (this._recordada) {
            this.refrescarFavoritos();
        } else {
            await this.cargarPagina(this.currentPage);
        }

        document.addEventListener('mousedown', this.cerrarMenuEstadoSiFuera);

        if (this.haySesion()) {
            await this.cargarEstadosDeColeccion();
        }
    },

    beforeUnmount() {
        if (!this.loading && this.games.length) {
            guardarCatalogo(this.consultaActual(), {
                games: this.games,
                totalCount: this.totalCount,
                favorites: this.favorites,
                statuses: this.statuses
            });
        }
        document.removeEventListener('mousedown', this.cerrarMenuEstadoSiFuera);
    },

    watch: {

        // al salir hacia otra pagina la consulta tambien cambia: no es cosa
        // del catalogo, y recargarlo escribiria sus filtros en la otra URL
        '$route.query.page'(nuevoValor) {
            if (this.$route.path !== '/content/overview') {
                return;
            }
            var pagina = parseInt(nuevoValor);
            if (!pagina || isNaN(pagina)) {
                pagina = 1;
            }
            if (pagina > 500) {
                pagina = 500;
            }
            if (pagina !== this.currentPage) {
                this.cargarPagina(pagina);
            }
        },

        async '$route.query.q'(nuevoValor) {
            if (this.$route.path !== '/content/overview') {
                return;
            }
            if (nuevoValor) {
                this.game_name = nuevoValor;
            } else {
                this.game_name = null;
            }
            await this.cargarPagina(1);
        }
    },

    methods: {

        async cargarPagina(pagina) {

            // si se vuelve a filtrar antes de que llegue la respuesta, solo
            // cuenta la ultima
            var pedido = this._pedido = (this._pedido || 0) + 1;
            this.loading = true;
            this.aparece = true;
            this.currentPage = pagina;

            // Pagina y filtros viven en la URL: se mantienen al recargar
            // y el enlace se puede compartir
            this.$router.replace({ query: this.consultaActual() });

            try {

                var respuesta = null;

                if (this.estaFiltrando) {
                    var filtrosCompletos = {
                        ordering: this.filters.ordering,
                        genres: this.filters.genres,
                        platforms: this.filters.platforms,
                        dateFrom: this.filters.dateFrom,
                        dateTo: this.filters.dateTo,
                        search: this.game_name || ''
                    };
                    respuesta = await obtenerJuegosFiltrados(pagina, POR_PAGINA, filtrosCompletos);
                } else {
                    respuesta = await obtenerJuegosDelCatalogo(pagina, POR_PAGINA);
                }

                if (pedido !== this._pedido) {
                    return;
                }

                if (this.$refs.pared) {
                    medirHuecos(this.$refs.pared.$el);
                    cortarEntradas(this.$refs.pared.$el, 'pared');
                } else if (this.$refs.filas) {
                    cortarEntradas(this.$refs.filas.$el, 'fila');
                }
                if (respuesta.games) {
                    this.games = respuesta.games;
                } else {
                    this.games = [];
                }

                if (respuesta.count) {
                    this.totalCount = respuesta.count;
                } else {
                    this.totalCount = 0;
                }

                if (this.totalPaginas > 0 && pagina > this.totalPaginas) {
                    await this.cargarPagina(this.totalPaginas);
                    return;
                }

                // Mostramos el grid enseguida y dejamos los favoritos
                // cargandose por detras para que la UI no espere
                this.loading = false;

                await this.refrescarFavoritos();

            } catch (error) {
                if (pedido !== this._pedido) {
                    return;
                }
                console.error(error);
                this.games = [];
                this.loading = false;
            }
        },

        // los que ya se conocen se quedan como estan mientras se comprueban
        async refrescarFavoritos() {
            if (!this.haySesion()) {
                return;
            }
            var revisados = await Promise.all(this.games.map(function (juego) {
                return consultarSiEsFavorito(juego.id).then(function (data) {
                    return { id: juego.id, es: data.is_favorite };
                }, function () {
                    return null;
                });
            }));
            for (var i = 0; i < revisados.length; i++) {
                var r = revisados[i];
                if (!r || seEstaColgando(r.id)) continue;
                if (r.es) this.favorites.add(r.id);
                else this.favorites.delete(r.id);
            }
        },

        async cargarEstadosDeColeccion() {
            try {
                var data = await listarEstadosDeJuego();
                var mapa = new Map();
                for (var i = 0; i < data.statuses.length; i++) {
                    mapa.set(data.statuses[i].id_game_api, data.statuses[i].status);
                }
                this.statuses = mapa;
            } catch (error) {
            }
        },

        manejarActualizacionEstado(datos) {
            var gameId = datos.gameId;
            var status = datos.status;

            var mapa = new Map(this.statuses);
            if (status) {
                mapa.set(gameId, status);
            } else {
                mapa.delete(gameId);
            }
            this.statuses = mapa;
        },

        aplicarFiltros(nuevosFiltros) {
            this.filters = {
                ordering: nuevosFiltros.ordering,
                genres: nuevosFiltros.genres,
                platforms: nuevosFiltros.platforms,
                dateFrom: nuevosFiltros.dateFrom,
                dateTo: nuevosFiltros.dateTo
            };
            this.filtrosAbiertos = false;
            this.cargarPagina(1);
        },

        limpiarFiltros() {
            this.filters = {
                ordering: '',
                genres: [],
                platforms: [],
                dateFrom: '',
                dateTo: ''
            };
            this.filtrosAbiertos = false;
            this.cargarPagina(1);
        },

        async alternarFavorito(gameId) {

            if (seEstaColgando(gameId)) return;
            var eraFavorito = this.favorites.has(gameId);

            try {
                if (eraFavorito) {
                    await quitarDeFavoritos(gameId);
                    this.favorites.delete(gameId);
                    // el backend borra tambien su estado al quitar el favorito
                    this.manejarActualizacionEstado({ gameId: gameId, status: null });
                    notificaciones.success("Game removed from your gallery.", { title: "Removed" });
                } else {
                    await agregarAFavoritos(gameId);
                    this.favorites.add(gameId);
                    notificaciones.success("Game added to your gallery.", { title: "Added" });
                }
            } catch (error) {
                console.error("Error al cambiar favorito:", error);

                var mensaje = "Game wasn't added to your gallery. Check your connection and try again.";
                if (eraFavorito) {
                    mensaje = "Game wasn't removed from your gallery. Check your connection and try again.";
                }
                notificaciones.error(mensaje, { title: "Gallery not updated" });
            }
        },

        claseMetacritic,

        // Al entrar directo por URL la sesion aun se esta restaurando y
        // estadoAutenticacion.usuario llega tarde: el token ya basta
        haySesion() {
            return !!(estadoAutenticacion.usuario || localStorage.getItem('token'));
        },

        formatearFecha(valor) {
            return formatearFechaCorta(valor);
        },

        // Un juego que aun no ha salido no puede estar "jugando" ni
        // "completado": el estado solo se ofrece a favoritos ya lanzados
        juegoYaSalio(juego) {
            if (!juego.release_date) {
                return false;
            }
            return new Date(juego.release_date + 'T00:00:00') <= new Date();
        },

        puedeCambiarEstado(juego) {
            return this.favorites.has(juego.id) && this.juegoYaSalio(juego);
        },

        soltarHueco,

        cambiarVista(nueva) {
            this.vista = nueva;
            this.aparece = true;
            this.$router.replace({ query: this.consultaActual() });
        },

        // Estado de la vista como query de la URL; solo lo que no es el
        // valor por defecto, para que el enlace limpio siga siendo limpio
        consultaActual() {
            var f = this.filters;
            var consulta = {};
            if (this.game_name) consulta.q = this.game_name;
            if (this.vista === 'checklist') consulta.view = 'checklist';
            if (f.ordering) consulta.sort = f.ordering;
            if (f.genres.length) consulta.genres = f.genres.join(',');
            if (f.platforms.length) consulta.platforms = f.platforms.join(',');
            if (f.dateFrom) consulta.from = String(f.dateFrom);
            if (f.dateTo) consulta.to = String(f.dateTo);
            if (this.currentPage > 1) consulta.page = String(this.currentPage);
            return consulta;
        },

        // Lee los filtros de la URL descartando valores que no son validos
        filtrosDesdeUrl(query) {
            var lista = function (valor) {
                return typeof valor === 'string' && valor ? valor.split(',').filter(Boolean) : [];
            };
            var anio = function (valor) {
                var n = parseInt(valor, 10);
                return n >= 1970 && n <= 2100 ? n : '';
            };
            return {
                ordering: typeof query.sort === 'string' && /^-?[a-z]+$/.test(query.sort) ? query.sort : '',
                genres: lista(query.genres).filter(function (g) { return /^[a-z0-9-]+$/.test(g); }),
                platforms: lista(query.platforms).filter(function (p) { return /^[0-9]+$/.test(p); }),
                dateFrom: anio(query.from),
                dateTo: anio(query.to)
            };
        },

        // Orden desde la cabecera de la checklist: alterna descendente y
        // ascendente sobre la misma columna (RAWG acepta "campo"/"-campo")
        ordenarPor(campo) {
            var actual = this.filters.ordering;
            var nuevo;
            if (campo === 'name') {
                nuevo = actual === 'name' ? '-name' : 'name';
            } else {
                nuevo = actual === '-' + campo ? campo : '-' + campo;
            }
            this.filters = Object.assign({}, this.filters, { ordering: nuevo });
            this.cargarPagina(1);
        },

        iconoOrden(campo) {
            var sentido = this.ariaSort(campo);
            if (sentido === 'ascending') return 'pi-arrow-up';
            if (sentido === 'descending') return 'pi-arrow-down';
            return 'pi-sort-alt cat-sort__idle';
        },

        limpiarBusqueda() {
            var consulta = {};
            for (var clave in this.$route.query) {
                if (clave !== 'q' && clave !== 'page') {
                    consulta[clave] = this.$route.query[clave];
                }
            }
            this.$router.push({ path: this.$route.path, query: consulta });
        },

        ariaSort(campo) {
            var actual = this.filters.ordering;
            if (actual === campo) {
                return 'ascending';
            }
            if (actual === '-' + campo) {
                return 'descending';
            }
            return 'none';
        },

        alternarMenuEstado(gameId) {
            this.menuEstadoAbierto = this.menuEstadoAbierto === gameId ? null : gameId;
        },

        cerrarMenuEstadoSiFuera(evento) {
            if (this.menuEstadoAbierto === null) {
                return;
            }
            if (evento.target.closest('.cat-row__status')) {
                return;
            }
            this.menuEstadoAbierto = null;
        },

        irADetalle(gameId) {
            this.$router.push('/game/' + gameId);
        }
    }
};
