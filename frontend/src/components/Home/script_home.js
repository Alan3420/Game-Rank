import { recogerTrailers, trailerLigero } from '../../services/trailers.js';
import { obtenerJuegosFiltrados } from '../../services/catalog_filters.js';
import { obtenerTendencias } from '../../services/tendencias.js';
import { obtenerListaDeFavoritos, agregarAFavoritos, quitarDeFavoritos } from '../../services/favorites_area.js';
import { estadoAutenticacion } from '../../store/autenticacion.js';
import { notificaciones } from '../../store/notificaciones.js';
import { STATUS_META, STATUS_LIST } from '../../utils/statusMeta.js';
import { claseMetacritic } from '../../utils/metacritic.js';
import { imagenRawg } from '../../utils/rawgImagen.js';

// la pared tiene tres pantallas: el trailer principal y dos laterales
const TRAILERS = 3;
const POR_PAGINA_PROXIMOS = 5;
const CARTAS_DESCUBRIR = 10;
const EN_PARED = 6;

const PESTANAS_DESCUBRIR = [
  { key: 'popular', label: 'Popular', ordering: '-added' },
  { key: 'aclamados', label: 'Acclaimed', ordering: '-metacritic' }
];

// orden en que se ensenan las salas del jugador en la Home
const ORDEN_SALAS = ['jugando', 'pendiente', 'pausado', 'completado'];

// Fecha local AAAA-MM-DD (RAWG filtra por dias, no por horas)
function fechaISO(fecha) {
  var mes = String(fecha.getMonth() + 1).padStart(2, '0');
  var dia = String(fecha.getDate()).padStart(2, '0');
  return fecha.getFullYear() + '-' + mes + '-' + dia;
}

function sinMovimiento() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// "Portal", "Portal and Hades", "Portal, Hades and Celeste"
function enumerar(nombres) {
  if (nombres.length < 2) return nombres.join('');
  return nombres.slice(0, -1).join(', ') + ' and ' + nombres[nombres.length - 1];
}


export default {

  data() {
    return {
      STATUS_META,
      STATUS_LIST,
      PESTANAS_DESCUBRIR,
      ORDEN_SALAS,
      NUMERALES: ['I', 'II', 'III', 'IV'],

      // La sala de proyeccion (invitado y jugador)
      trailers: [],
      trailersListos: false,
      videoPausado: sinMovimiento(),
      pantallaEstrecha: window.matchMedia('(max-width: 760px)').matches,

      // Invitado: sala elegida en la prueba
      estadoDemo: null,

      // Jugador
      favoritos: [],
      favoritosCargados: false,
      descubrir: [],
      descubrirLoading: true,
      tabDescubrir: 'popular',
      paginaDescubrir: 1,
      ocupadoId: null,
      mejoresAnio: [],
      mejoresLoading: true,
      novedades: [],
      novedadesLoading: true,
      tendencias: [],
      tendenciaClave: 'mas_coleccion',
      tendenciasLoading: true,
      proximos: [],
      proximosLoading: true,
      paginaProximos: 1,
      totalProximos: 0
    };
  },

  computed: {
    estadoAutenticacion() {
      return estadoAutenticacion;
    },

    esJugador() {
      return Boolean(estadoAutenticacion.usuario);
    },

    nombreJugador() {
      var usuario = estadoAutenticacion.usuario;
      return usuario && usuario.name ? usuario.name : 'player';
    },

    anioActual() {
      return new Date().getFullYear();
    },

    principal() {
      return this.trailers.length ? this.trailers[0] : null;
    },

    laterales() {
      return this.trailers.slice(1, TRAILERS);
    },

    // Juego de la prueba del invitado: el del trailer principal
    juegoDemo() {
      if (this.principal) return this.principal;
      return { id: null, name: 'Your next game', metacritic: null, imge_url: null, release_date: null };
    },

    estadoPorJuego() {
      var mapa = {};
      this.favoritos.forEach(function (juego) {
        mapa[juego.id] = juego.status || null;
      });
      return mapa;
    },

    idsPropios() {
      return new Set(this.favoritos.map(function (juego) { return juego.id; }));
    },

    // Lo que el jugador tiene colgado, primero lo que esta jugando
    enPared() {
      var lista = this.favoritos.slice();
      lista.sort(function (a, b) {
        var ia = ORDEN_SALAS.indexOf(a.status);
        var ib = ORDEN_SALAS.indexOf(b.status);
        return (ia === -1 ? 9 : ia) - (ib === -1 ? 9 : ib);
      });
      return lista.slice(0, EN_PARED);
    },

    // Una frase sobre su galeria para el hero del jugador
    fraseGaleria() {
      if (!this.favoritosCargados) return '';
      var total = this.favoritos.length;
      if (!total) return 'Your walls are bare. Hang the first game from the wall below.';
      var jugando = this.favoritos.filter(function (j) { return j.status === 'jugando'; })
        .map(function (j) { return j.name; });
      var frase = total + (total === 1 ? ' game hangs' : ' games hang') + ' in your gallery.';
      if (jugando.length === 1) frase += ' You\'re playing ' + jugando[0] + '.';
      else if (jugando.length > 1 && jugando.length <= 3) frase += ' You\'re playing ' + enumerar(jugando) + '.';
      else if (jugando.length > 3) frase += ' You\'re playing ' + jugando.length + ' of them.';
      return frase;
    },

    totalPaginasProximos() {
      if (!this.totalProximos) return 1;
      // RAWG corta en la pagina 500 aunque el count diga mas
      return Math.min(Math.ceil(this.totalProximos / POR_PAGINA_PROXIMOS), 500);
    }
  },

  async mounted() {
    this.cargarTrailers();
    if (!this.esJugador && !localStorage.getItem('token')) return;

    this.cargarFavoritosYDescubrir();
    this.cargarMejoresDelAnio();
    this.cargarNovedadesDelMes();
    this.cargarTendencias();
    this.cargarProximos(1);
  },

  beforeUnmount() {
    this._desmontada = true;
    this.desmontarSala();
    if (this._vigia) this._vigia.disconnect();
  },

  methods: {
    claseMetacritic,

    anioDe(valor) {
      return valor ? String(valor).slice(0, 4) : '';
    },

    unirDatos(...partes) {
      return partes.filter(Boolean).join(' · ');
    },

    cartel(juego) {
      return juego && juego.imge_url ? imagenRawg(juego.imge_url, 'wide') : null;
    },

    // el principal llena la pantalla en escritorio; los laterales y el
    // movil se conforman con la version ligera
    fuenteVideo(trailer, esPrincipal) {
      if (esPrincipal && !this.pantallaEstrecha) return trailer.video_url;
      return trailerLigero(trailer.video_url);
    },

    mesCorto(valor) {
      return new Date(valor + 'T00:00:00').toLocaleString('en', { month: 'short' });
    },

    // "Oct 6", con el año solo si no es el actual
    fechaLanzamiento(valor) {
      if (!valor) return 'TBA';
      var texto = this.mesCorto(valor) + ' ' + Number(valor.split('-')[2]);
      if (Number(this.anioDe(valor)) !== this.anioActual) texto += ', ' + this.anioDe(valor);
      return texto;
    },

    cuentaAtras(valor) {
      if (!valor) return '';
      var hoy = new Date();
      hoy.setHours(0, 0, 0, 0);
      var dias = Math.round((new Date(valor + 'T00:00:00') - hoy) / 86400000);
      if (dias < 0) return '';
      if (dias === 0) return 'Today';
      if (dias === 1) return 'Tomorrow';
      return 'In ' + dias + ' days';
    },

    // ── la sala de proyeccion ──
    async cargarTrailers() {
      var self = this;
      try {
        await recogerTrailers(TRAILERS, function (trailer) {
          if (self.trailers.length < TRAILERS) self.trailers.push(trailer);
          self.$nextTick(self.vigilarVideos);
        });
      } catch (error) {
        // sin trailers la sala se queda con su fondo y el texto
      }
      this.trailersListos = true;
      this.$nextTick(this.prepararSala);
    },

    // GSAP va aparte (import dinamico): la Home es la primera pagina que
    // se carga y la sala ya se ve entera en su version estatica
    async prepararSala() {
      this.desmontarSala();
      if (!this.$refs.sala || !this.principal) return;
      var modulo = await import('./proyeccion.js');
      if (this._desmontada || !this.$refs.sala) return;
      this._sala = modulo.montarProyeccion(this.$refs.sala);
    },

    desmontarSala() {
      if (this._sala) {
        this._sala.desmontar();
        this._sala = null;
      }
    },

    // Solo suena (en silencio) lo que se ve: un trailer fuera de la
    // pantalla o tapado por el recorte de la sala se pausa solo
    vigilarVideos() {
      if (!this.$refs.sala || !('IntersectionObserver' in window)) return;
      var self = this;
      if (!this._vigia) {
        this._visibles = new Set();
        this._vigia = new IntersectionObserver(function (entradas) {
          entradas.forEach(function (entrada) {
            if (entrada.isIntersecting) self._visibles.add(entrada.target);
            else self._visibles.delete(entrada.target);
            self.aplicarReproduccion(entrada.target);
          });
        }, { threshold: 0.35 });
      }
      this.$refs.sala.querySelectorAll('video').forEach(function (video) {
        self._vigia.observe(video);
      });
    },

    aplicarReproduccion(video) {
      if (!this.videoPausado && this._visibles && this._visibles.has(video)) {
        var promesa = video.play();
        if (promesa && promesa.catch) promesa.catch(function () {});
      } else {
        video.pause();
      }
    },

    alternarVideos() {
      this.videoPausado = !this.videoPausado;
      if (!this.$refs.sala) return;
      var self = this;
      this.$refs.sala.querySelectorAll('video').forEach(function (video) {
        self.aplicarReproduccion(video);
      });
    },

    // ── jugador ──
    async cargarFavoritosYDescubrir() {
      try {
        var datos = await obtenerListaDeFavoritos();
        this.favoritos = (datos && datos.favorites) ? datos.favorites : [];
      } catch (error) {
        this.favoritos = [];
      }
      this.favoritosCargados = true;
      this.cargarDescubrir(1);
    },

    async cargarDescubrir(pagina) {
      this.descubrirLoading = true;
      this.paginaDescubrir = pagina;
      var pestana = PESTANAS_DESCUBRIR.find((p) => p.key === this.tabDescubrir) || PESTANAS_DESCUBRIR[0];
      try {
        var datos = await obtenerJuegosFiltrados(pagina, 20, { ordering: pestana.ordering });
        var propios = this.idsPropios;
        this.descubrir = ((datos && datos.games) || []).filter(function (j) {
          return j.imge_url && !propios.has(j.id);
        }).slice(0, CARTAS_DESCUBRIR);
      } catch (error) {
        console.error('Error cargando descubrir:', error);
        this.descubrir = [];
      } finally {
        this.descubrirLoading = false;
      }
    },

    elegirDescubrir(key) {
      if (this.tabDescubrir === key) return;
      this.tabDescubrir = key;
      this.cargarDescubrir(1);
    },

    masDescubrir() {
      this.cargarDescubrir(this.paginaDescubrir + 1);
    },

    esFavorito(id) {
      return this.idsPropios.has(id);
    },

    // El corazon cuelga o descuelga el juego. Lo que se cuelga desde
    // Descubrir se queda a la vista con el corazon lleno.
    async alternarFavorito(id) {
      if (this.ocupadoId) return;
      var juego = this.descubrir.find(function (j) { return j.id === id; })
        || this.favoritos.find(function (j) { return j.id === id; });
      if (!juego) return;
      var quitar = this.esFavorito(id);
      this.ocupadoId = id;
      try {
        if (quitar) {
          await quitarDeFavoritos(id);
          this.favoritos = this.favoritos.filter(function (j) { return j.id !== id; });
          notificaciones.success(juego.name + ' is off your walls.', { title: 'Removed' });
        } else {
          await agregarAFavoritos(id);
          this.favoritos = this.favoritos.concat([Object.assign({}, juego, { status: null })]);
          notificaciones.success(juego.name + ' hangs in your gallery. Give it a room from its page.', { title: 'Added' });
        }
      } catch (error) {
        notificaciones.error(quitar
          ? 'The game is still in your gallery. Check your connection and try again.'
          : "The game wasn't added to your gallery. Check your connection and try again.",
          { title: 'Gallery not updated' });
      } finally {
        this.ocupadoId = null;
      }
    },

    manejarActualizacionEstado(evento) {
      this.favoritos = this.favoritos.map(function (j) {
        return j.id === evento.gameId ? Object.assign({}, j, { status: evento.status }) : j;
      });
    },

    async cargarMejoresDelAnio() {
      this.mejoresLoading = true;
      try {
        // RAWG casi no tiene Metacritic de lo reciente: el ranking del año
        // usa la valoracion de sus jugadores (0-5)
        var datos = await obtenerJuegosFiltrados(1, 10, {
          ordering: '-rating',
          dates: this.anioActual + '-01-01,' + fechaISO(new Date())
        });
        this.mejoresAnio = ((datos && datos.games) || []).filter(function (j) { return j.rating > 0; }).slice(0, 5);
      } catch (error) {
        console.error('Error cargando lo mejor del año:', error);
        this.mejoresAnio = [];
      } finally {
        this.mejoresLoading = false;
      }
    },

    async cargarNovedadesDelMes() {
      this.novedadesLoading = true;
      try {
        var hoy = new Date();
        var inicioMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
        var datos = await obtenerJuegosFiltrados(1, 5, {
          ordering: '-added',
          dates: fechaISO(inicioMes) + ',' + fechaISO(hoy)
        });
        this.novedades = ((datos && datos.games) || []).slice(0, 5);
      } catch (error) {
        console.error('Error cargando novedades del mes:', error);
        this.novedades = [];
      } finally {
        this.novedadesLoading = false;
      }
    },

    // Avance de tendencias: lo mas coleccionado, o la primera lista con datos
    async cargarTendencias() {
      this.tendenciasLoading = true;
      try {
        var datos = await obtenerTendencias();
        var claves = ['mas_coleccion', 'mas_favoritos', 'mejor_valorados', 'mas_comentados'];
        var lista = [];
        for (var i = 0; i < claves.length && !lista.length; i++) {
          if (datos && datos[claves[i]] && datos[claves[i]].length) {
            lista = datos[claves[i]];
            this.tendenciaClave = claves[i];
          }
        }
        this.tendencias = lista.slice(0, 5);
      } catch (error) {
        this.tendencias = [];
      } finally {
        this.tendenciasLoading = false;
      }
    },

    // el backend da la etiqueta en espanol (stat_label): la rehacemos
    etiquetaTendencia(juego) {
      var valor = juego.stat_value;
      if (valor === null || valor === undefined) return '';
      if (this.tendenciaClave === 'mejor_valorados') return Number(valor).toFixed(1) + ' out of 5';
      var total = Math.round(Number(valor));
      var nombres = {
        mas_coleccion: ['player', 'players'],
        mas_favoritos: ['gallery', 'galleries'],
        mas_comentados: ['review', 'reviews']
      };
      var par = nombres[this.tendenciaClave] || ['', ''];
      return total + ' ' + (total === 1 ? par[0] : par[1]);
    },

    async cargarProximos(pagina) {
      this.proximosLoading = true;
      this.paginaProximos = pagina;
      try {
        // /content/release solo mira hasta el 31 de diciembre del año en
        // curso (a final de año se queda vacio): pedimos los mas esperados
        // de los proximos doce meses al catalogo
        var manana = new Date();
        manana.setDate(manana.getDate() + 1);
        var dentroDeUnAnio = new Date(manana.getFullYear() + 1, manana.getMonth(), manana.getDate());
        var datos = await obtenerJuegosFiltrados(pagina, POR_PAGINA_PROXIMOS, {
          ordering: '-added',
          dates: fechaISO(manana) + ',' + fechaISO(dentroDeUnAnio)
        });
        // los mas esperados, y dentro de la pagina por fecha de salida
        this.proximos = ((datos && datos.games) || []).slice().sort(function (a, b) {
          return String(a.release_date || '9999').localeCompare(String(b.release_date || '9999'));
        });
        this.totalProximos = (datos && datos.count) ? datos.count : 0;
      } catch (error) {
        console.error('Error cargando proximos lanzamientos:', error);
        this.proximos = [];
      } finally {
        this.proximosLoading = false;
      }
    },

    // Pestanas con flechas (patron WAI-ARIA de tabs)
    moverPestana(evento, lista, actual, asignar) {
      var contenedor = evento.currentTarget;
      var indice = lista.indexOf(actual);
      var siguiente;
      if (evento.key === 'ArrowRight') siguiente = (indice + 1) % lista.length;
      else if (evento.key === 'ArrowLeft') siguiente = (indice - 1 + lista.length) % lista.length;
      else if (evento.key === 'Home') siguiente = 0;
      else if (evento.key === 'End') siguiente = lista.length - 1;
      else return;
      evento.preventDefault();
      asignar(lista[siguiente]);
      this.$nextTick(function () {
        var activo = contenedor.querySelector('[aria-selected="true"]');
        if (activo) activo.focus();
      });
    }
  }
};
