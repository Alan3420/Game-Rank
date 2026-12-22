import { ahorraDatos } from '../../utils/ahorraDatos.js';
import { t, locale, numero, fecha } from '../../i18n/index.js';
import { recogerTrailers, trailerLigero } from '../../services/trailers.js';
import { agregarAFavoritos, quitarDeFavoritos } from '../../services/favorites_area.js';
import { peticionesHome, claveHome, POR_PAGINA_PROXIMOS, TRAILERS_PARED } from './peticionesHome.js';
import { recoger } from '../../store/precarga.js';
import { tareaApertura } from '../../apertura/apertura.js';
import { esTelefono } from '../../utils/esTelefono.js';
import { estadoAutenticacion } from '../../store/autenticacion.js';
import { notificaciones } from '../../store/notificaciones.js';
import { STATUS_META, STATUS_LIST } from '../../utils/statusMeta.js';
import { claseMetacritic } from '../../utils/metacritic.js';
import { imagenRawg } from '../../utils/rawgImagen.js';
import { prepararEntradas } from '../../utils/entradas.js';
import { cortarEntradas, medirHuecos, soltarHueco } from '../../utils/mudanza.js';

const TRAILERS = TRAILERS_PARED;
const CARTAS_DESCUBRIR = 10;
const EN_PARED = 6;

// "For you" solo aparece, y va primera, cuando hay recomendaciones
const PESTANA_PARA_TI = { key: 'paraTi', get label() { return t('inicio.paraTi'); } };
const PESTANAS_DESCUBRIR = [
  { key: 'popular', get label() { return t('inicio.populares'); }, ordering: '-added' },
  { key: 'aclamados', get label() { return t('inicio.aclamados'); }, ordering: '-metacritic' }
];

// orden en que se ensenan las salas del jugador en la Home
const ORDEN_SALAS = ['jugando', 'pendiente', 'pausado', 'completado'];

// las secciones que ya se han preparado: al volver a la Home no entran otra
// vez, tambien si se bajo de golpe por encima de ellas
const encendidas = new Set();

function sinMovimiento() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}


export default {

  data() {
    return {
      STATUS_META,
      STATUS_LIST,
      PESTANAS_DESCUBRIR,

      // La sala de proyeccion (invitado y jugador)
      trailers: [],
      trailersListos: false,
      videoPausado: sinMovimiento() || ahorraDatos(),
      pantallaEstrecha: window.matchMedia('(max-width: 760px)').matches,

      // Jugador
      favoritos: [],
      favoritosCargados: false,
      descubrir: [],
      paraTi: [],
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
      // la que se ve, y hacia que lado ha pasado
      paginaPuesta: 1,
      pasaPagina: 0,
      totalProximos: 0
    };
  },

  computed: {
    pestanasDescubrir() {
      return this.paraTi.length ? [PESTANA_PARA_TI].concat(PESTANAS_DESCUBRIR) : PESTANAS_DESCUBRIR;
    },

    estadoAutenticacion() {
      return estadoAutenticacion;
    },

    esJugador() {
      return Boolean(estadoAutenticacion.usuario);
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
      return { id: null, name: t('inicio.tuProximo'), metacritic: null, imge_url: null, release_date: null };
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


    totalPaginasProximos() {
      if (!this.totalProximos) return 1;
      // RAWG corta en la pagina 500 aunque el count diga mas
      return Math.min(Math.ceil(this.totalProximos / POR_PAGINA_PROXIMOS), 500);
    }
  },

  async mounted() {
    this.cargarTrailers();
    this._entradas = [];
    if (!this.esJugador && !localStorage.getItem('token')) return;

    this.encender('titulos', '.hm-head, .hm-col__head', this.$el);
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
    (this._entradas || []).forEach(function (vigia) { vigia.disconnect(); });
  },

  methods: {
    claseMetacritic,
    soltarHueco,

    // Lo que acaba de llegar a una seccion espera a que se baje hasta ella
    async encender(clave, selector, raiz) {
      if (encendidas.has(clave)) return;
      await this.$nextTick();
      var lista = raiz || this.$refs[clave];
      lista = lista && (lista.$el || lista);
      if (this._desmontada || !lista) return;
      encendidas.add(clave);
      var vigia = prepararEntradas(lista, selector);
      if (vigia) this._entradas.push(vigia);
    },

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
      return new Date(valor + 'T00:00:00').toLocaleString(locale(), { month: 'short' });
    },

    // "Oct 6" / "6 oct", con el año solo si no es el actual; el orden lo pone el idioma
    fechaLanzamiento(valor) {
      if (!valor) return t('inicio.sinFecha');
      var opciones = { month: 'short', day: 'numeric' };
      if (Number(this.anioDe(valor)) !== this.anioActual) opciones.year = 'numeric';
      return fecha(valor + 'T00:00:00', opciones) || t('inicio.sinFecha');
    },

    cuentaAtras(valor) {
      if (!valor) return '';
      var hoy = new Date();
      hoy.setHours(0, 0, 0, 0);
      var dias = Math.round((new Date(valor + 'T00:00:00') - hoy) / 86400000);
      if (dias < 0) return '';
      if (dias === 0) return t('inicio.hoy');
      if (dias === 1) return t('inicio.manana');
      return t('inicio.enDias', { n: dias });
    },

    // ── la sala de proyeccion ──
    async cargarTrailers() {
      var self = this;
      // la apertura de la primera visita espera a que las pantallas se vean
      var finApertura = tareaApertura();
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
      this.$nextTick(function () {
        self.esperarPantallas().finally(finApertura);
      });
    },

    // los trailers que se ven al entrar, listos para reproducirse (o su
    // cartel, si los videos estan en pausa)
    esperarPantallas() {
      var sala = this.$refs.sala;
      if (!sala) return Promise.resolve();
      var self = this;
      var ancho = window.innerWidth;
      var alto = window.innerHeight;
      var visibles = Array.from(sala.querySelectorAll('video')).filter(function (video) {
        var caja = video.getBoundingClientRect();
        return caja.width > 0 && caja.bottom > 0 && caja.top < alto && caja.right > 0 && caja.left < ancho;
      });
      return Promise.all(visibles.map(function (video) {
        return self.videoListo(video);
      }));
    },

    videoListo(video) {
      // en el telefono basta con el cartel: el video se pone en marcha despues
      var soloCartel = this.videoPausado || esTelefono();
      return new Promise(function (resolve) {
        if (soloCartel) {
          if (!video.poster) return resolve();
          var cartel = new Image();
          cartel.onload = resolve;
          cartel.onerror = resolve;
          cartel.src = video.poster;
          return;
        }
        if (video.readyState >= 3) return resolve();
        var limite = setTimeout(listo, 8000);
        function listo() {
          clearTimeout(limite);
          video.removeEventListener('canplay', listo);
          video.removeEventListener('error', listo);
          resolve();
        }
        video.addEventListener('canplay', listo);
        video.addEventListener('error', listo);
      });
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
        var datos = await recoger(claveHome('favoritos'), peticionesHome.favoritos);
        this.favoritos = (datos && datos.favorites) ? datos.favorites : [];
      } catch (error) {
        this.favoritos = [];
      }
      this.favoritosCargados = true;
      this.encender('paredes', ':scope > li');

      // con recomendaciones, Discover abre en "For you"
      var recomendadas = await recoger(claveHome('paraTi'), peticionesHome.paraTi);
      this.paraTi = ((recomendadas && recomendadas.games) || []).slice(0, CARTAS_DESCUBRIR);
      if (this.paraTi.length) this.tabDescubrir = PESTANA_PARA_TI.key;
      this.cargarDescubrir(1);
    },

    async cargarDescubrir(pagina) {
      // si se cambia de pestaña antes de que llegue, solo cuenta la ultima
      var pedido = this._pedido = (this._pedido || 0) + 1;
      if (this.tabDescubrir === PESTANA_PARA_TI.key) {
        // ya llegan calculadas y sin lo que esta en la galeria
        this.paginaDescubrir = 1;
        this.ponerDescubrir(this.paraTi);
        return;
      }
      this.descubrirLoading = true;
      this.paginaDescubrir = pagina;
      var pestana = PESTANAS_DESCUBRIR.find((p) => p.key === this.tabDescubrir) || PESTANAS_DESCUBRIR[0];
      try {
        var datos = await recoger(claveHome('descubrir', pagina, pestana.ordering), function () {
          return peticionesHome.descubrir(pagina, pestana.ordering);
        });
        if (pedido !== this._pedido) return;
        var propios = this.idsPropios;
        this.ponerDescubrir(((datos && datos.games) || []).filter(function (j) {
          return j.imge_url && !propios.has(j.id);
        }).slice(0, CARTAS_DESCUBRIR));
      } catch (error) {
        if (pedido !== this._pedido) return;
        console.error('Error cargando descubrir:', error);
        this.ponerDescubrir([]);
      }
    },

    ponerDescubrir(juegos) {
      var pared = this.$refs.descubrir && this.$refs.descubrir.$el;
      if (pared) {
        // la que aun estuviera entrando se corta: ya manda la reordenacion
        pared.querySelectorAll(':scope > li').forEach(function (li) { delete li.dataset.entra; });
        medirHuecos(pared);
        cortarEntradas(pared, 'pared');
      }
      this.descubrir = juegos;
      this.descubrirLoading = false;
      if (!pared) this.encender('descubrir', ':scope > li');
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
          notificaciones.success(t('inicio.quitado', { nombre: juego.name }), { title: t('inicio.quitadoTitulo') });
        } else {
          await agregarAFavoritos(id);
          this.favoritos = this.favoritos.concat([Object.assign({}, juego, { status: null })]);
          notificaciones.success(t('inicio.anadido', { nombre: juego.name }), { title: t('inicio.anadidoTitulo') });
        }
      } catch (error) {
        notificaciones.error(quitar
          ? t('inicio.noQuitado')
          : t('inicio.noAnadido'),
          { title: t('inicio.noActualizada') });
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
        var datos = await recoger(claveHome('mejoresDelAnio'), peticionesHome.mejoresDelAnio);
        this.mejoresAnio = ((datos && datos.games) || []).filter(function (j) { return j.rating > 0; }).slice(0, 5);
      } catch (error) {
        console.error('Error cargando lo mejor del año:', error);
        this.mejoresAnio = [];
      } finally {
        this.mejoresLoading = false;
        this.encender('mejores', ':scope > li');
      }
    },

    async cargarNovedadesDelMes() {
      this.novedadesLoading = true;
      try {
        var datos = await recoger(claveHome('novedades'), peticionesHome.novedades);
        this.novedades = ((datos && datos.games) || []).slice(0, 5);
      } catch (error) {
        console.error('Error cargando novedades del mes:', error);
        this.novedades = [];
      } finally {
        this.novedadesLoading = false;
        this.encender('novedades', ':scope > li');
      }
    },

    // Avance de tendencias: lo mas coleccionado, o la primera lista con datos
    async cargarTendencias() {
      this.tendenciasLoading = true;
      try {
        var datos = await recoger(claveHome('tendencias'), peticionesHome.tendencias);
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
        this.encender('tendencias', ':scope > li');
      }
    },

    // el backend da la etiqueta en espanol (stat_label): la rehacemos
    etiquetaTendencia(juego) {
      var valor = juego.stat_value;
      if (valor === null || valor === undefined) return '';
      if (this.tendenciaClave === 'mejor_valorados') return t('inicio.sobre5Valor', { valor: numero(valor, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) });
      var total = Math.round(Number(valor));
      var claves = { mas_coleccion: 'jugadores', mas_favoritos: 'galerias', mas_comentados: 'resenas' };
      return claves[this.tendenciaClave] ? t('inicio.' + claves[this.tendenciaClave], { n: total }) : String(total);
    },

    async cargarProximos(pagina) {
      this.proximosLoading = true;
      var primera = !this.proximos.length;
      this.paginaProximos = pagina;
      try {
        var datos = await recoger(claveHome('proximos', pagina), function () {
          return peticionesHome.proximos(pagina);
        });
        // los mas esperados, y dentro de la pagina por fecha de salida
        this.proximos = ((datos && datos.games) || []).slice().sort(function (a, b) {
          return String(a.release_date || '9999').localeCompare(String(b.release_date || '9999'));
        });
        this.totalProximos = (datos && datos.count) ? datos.count : 0;
        this.pasaPagina = primera ? 0 : Math.sign(pagina - this.paginaPuesta);
        this.paginaPuesta = pagina;
      } catch (error) {
        console.error('Error cargando proximos lanzamientos:', error);
        this.proximos = [];
      } finally {
        this.proximosLoading = false;
        if (primera) this.encender('proximos', ':scope > li');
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
