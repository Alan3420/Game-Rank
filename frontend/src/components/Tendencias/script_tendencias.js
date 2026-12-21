import { obtenerTendencias } from '../../services/tendencias';
import { listarEstadosDeJuego } from '../../services/user_game_status.js';
import { prepararEntradas, contarHasta } from '../../utils/entradas.js';
import { STATUS_META } from '../../utils/statusMeta.js';

// Orden de las salas; el slug es el ancla y lo que va en ?board=
const SECCIONES = [
  {
    key: 'mas_coleccion',
    slug: 'collected',
    titulo: 'Most collected',
    descripcion: 'The games hanging in the most galleries.',
    nota: 'Players with the game in their gallery, any room. Equal values share a place.'
  },
  {
    key: 'mejor_valorados',
    slug: 'rated',
    titulo: 'Top rated',
    descripcion: 'The highest average score in player reviews.',
    nota: 'Average review score out of 5, games with at least 3 reviews. Equal values share a place.'
  },
  {
    key: 'mas_comentados',
    slug: 'reviewed',
    titulo: 'Most reviewed',
    descripcion: 'The games players have written the most about.',
    nota: 'Number of written reviews. Equal values share a place.'
  },
  {
    key: 'mas_favoritos',
    slug: 'favorited',
    titulo: 'Most favorited',
    descripcion: 'The games players come back to most often.',
    nota: 'Number of players who marked the game as a favorite. Equal values share a place.'
  }
];

function valorNumerico(juego) {
  return Number(juego.stat_value) || 0;
}

export default {

  data() {
    return {
      STATUS_META,
      tendencias: null,
      estados: {},
      actual: SECCIONES[0].key,
      loading: true,
      error: null
    };
  },

  computed: {
    // Cada sala con sus juegos, puestos (con empates), maximo y ventaja
    salas() {
      var datos = this.tendencias || {};
      var self = this;
      return SECCIONES.map(function (seccion) {
        var juegos = datos[seccion.key] || [];
        var puestos = [];
        for (var i = 0; i < juegos.length; i++) {
          if (i > 0 && self.valorDe(seccion.key, juegos[i]) === self.valorDe(seccion.key, juegos[i - 1])) {
            puestos.push(puestos[i - 1]);
          } else {
            puestos.push(i + 1);
          }
        }
        var maximo = seccion.key === 'mejor_valorados' ? 5 : 0;
        if (!maximo) {
          juegos.forEach(function (j) { maximo = Math.max(maximo, valorNumerico(j)); });
        }
        return Object.assign({}, seccion, {
          juegos: juegos,
          puestos: puestos,
          maximo: maximo,
          ventaja: self.ventajaDe(seccion.key, juegos, puestos)
        });
      });
    }
  },

  mounted() {
    this.cargar();
  },

  beforeUnmount() {
    if (this._vigia) this._vigia.disconnect();
    if (this._entradas) this._entradas.disconnect();
  },

  methods: {
    async cargar() {
      this.loading = true;
      this.error = null;
      try {
        var resultados = await Promise.all([obtenerTendencias(), this.cargarEstados()]);
        this.tendencias = resultados[0];
      } catch (error) {
        console.error('Error cargando tendencias:', error);
        this.error = "Trends didn't load. Check your connection and try again.";
      } finally {
        this.loading = false;
      }
      if (!this.error) {
        this.$nextTick(this.alCargar);
      }
    },

    // Abre en la sala que pide la URL y vigila cual se esta viendo
    alCargar() {
      if (this._entradas) this._entradas.disconnect();
      this._entradas = prepararEntradas(this.$el, '.tr-first, .tr-list > li', function (pieza, espera) {
        var primera = pieza.classList.contains('tr-first');
        contarHasta(pieza.querySelector('.tr-cifra'), espera + (primera ? 420 : 160));
      });
      var slug = this.$route.query.board;
      var sala = SECCIONES.find(function (s) { return s.slug === slug; });
      if (sala && sala !== SECCIONES[0]) {
        var el = document.getElementById('tr-' + sala.slug);
        if (el) el.scrollIntoView({ block: 'start' });
      }
      this.vigilarSalas();
    },

    vigilarSalas() {
      if (!('IntersectionObserver' in window)) return;
      var self = this;
      if (this._vigia) this._vigia.disconnect();
      this._vigia = new IntersectionObserver(function (entradas) {
        entradas.forEach(function (entrada) {
          if (!entrada.isIntersecting) return;
          var seccion = SECCIONES.find(function (s) { return 'tr-' + s.slug === entrada.target.id; });
          if (seccion) self.actual = seccion.key;
        });
      }, { rootMargin: '-35% 0px -60% 0px' });
      SECCIONES.forEach(function (s) {
        var el = document.getElementById('tr-' + s.slug);
        if (el) self._vigia.observe(el);
      });
    },

    irA(sala) {
      var el = document.getElementById('tr-' + sala.slug);
      if (!el) return;
      var suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: suave ? 'smooth' : 'auto', block: 'start' });
      el.focus({ preventScroll: true });
      var query = Object.assign({}, this.$route.query);
      if (sala.slug === SECCIONES[0].slug) delete query.board;
      else query.board = sala.slug;
      this.$router.replace({ query: query });
    },

    // Estados del jugador: solo para marcar lo que ya tiene colgado
    async cargarEstados() {
      try {
        var data = await listarEstadosDeJuego();
        var mapa = {};
        ((data && data.statuses) || []).forEach(function (fila) {
          mapa[fila.id_game_api] = fila.status;
        });
        this.estados = mapa;
      } catch (error) {
        this.estados = {};
      }
    },

    estadoDe(id) {
      return this.estados[id] || null;
    },

    unirDatos(...partes) {
      return partes.filter(Boolean).join(' · ');
    },

    resenas(n) {
      return n + (n === 1 ? ' review' : ' reviews');
    },

    anioDe(juego) {
      return juego.release_date ? String(juego.release_date).slice(0, 4) : '';
    },

    // Distancia del primero sobre el segundo
    ventajaDe(clave, juegos, puestos) {
      if (juegos.length < 2) return '';
      if (puestos[1] === 1) return 'Tied for first';
      var diferencia = valorNumerico(juegos[0]) - valorNumerico(juegos[1]);
      if (clave === 'mejor_valorados') return 'Leads No. 2 by ' + diferencia.toFixed(1);
      return 'Leads No. 2 by ' + Math.round(diferencia);
    },

    valorDe(clave, juego) {
      if (juego.stat_value === null || juego.stat_value === undefined) return '—';
      if (clave === 'mejor_valorados') return Number(juego.stat_value).toFixed(1);
      return Math.round(Number(juego.stat_value));
    },

    unidadDe(clave, juego) {
      var n = Math.round(valorNumerico(juego));
      if (clave === 'mejor_valorados') return 'out of 5';
      if (clave === 'mas_coleccion') return n === 1 ? 'player' : 'players';
      if (clave === 'mas_comentados') return n === 1 ? 'review' : 'reviews';
      return n === 1 ? 'favorite' : 'favorites';
    },

    proporcion(sala, juego) {
      if (!sala.maximo) return 0;
      return Math.max(4, Math.round((valorNumerico(juego) / sala.maximo) * 100));
    }
  }
};
