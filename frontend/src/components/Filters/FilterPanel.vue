<template>
  <div ref="raiz" class="fb">
    <div class="fb__bar">
      <div class="fb__filters" role="group" :aria-label="$t('catalogo.filtros.grupo')">
        <div v-for="grupo in grupos" :key="grupo.id" class="fb__item">
          <button
            :ref="(el) => { disparadores[grupo.id] = el; }"
            type="button"
            class="fb__trigger"
            :class="{ 'is-set': grupo.cuenta > 0 }"
            :aria-expanded="abierto === grupo.id"
            :aria-controls="'fb-pop-' + grupo.id"
            @click="alternar(grupo.id)"
          >
            {{ grupo.titulo }}
            <span v-if="grupo.cuenta > 0" class="fb__count">{{ grupo.cuenta }}</span>
            <i aria-hidden="true" class="pi pi-chevron-down fb__chev"></i>
          </button>

          <Transition name="fb-pop">
            <div v-if="abierto === grupo.id" :id="'fb-pop-' + grupo.id" class="fb__pop"
              role="group" :aria-label="grupo.titulo" @keydown.esc.stop="cerrar(true)">

              <div v-if="grupo.id !== 'year'" class="fb__options">
                <button
                  v-for="op in grupo.opciones"
                  :key="op.value"
                  type="button"
                  class="fb__option"
                  :aria-pressed="grupo.seleccion.includes(op.value)"
                  @click="alternarOpcion(grupo.id, op.value)"
                >
                  <span class="fb__tick" aria-hidden="true"><i class="pi pi-check"></i></span>
                  {{ op.label }}
                </button>
              </div>

              <form v-else class="fb__years" @submit.prevent="aplicarAnios">
                <label class="fb__year">
                  <span>{{ $t('catalogo.filtros.desde') }}</span>
                  <input id="filtro-anio-desde" v-model.number="anioDesde" name="year_from" type="number"
                    inputmode="numeric" autocomplete="off" min="1980" :max="anioActual" placeholder="1980" />
                </label>
                <span class="fb__dash" aria-hidden="true">–</span>
                <label class="fb__year">
                  <span>{{ $t('catalogo.filtros.hasta') }}</span>
                  <input id="filtro-anio-hasta" v-model.number="anioHasta" name="year_to" type="number"
                    inputmode="numeric" autocomplete="off" min="1980" :max="anioActual" :placeholder="String(anioActual)" />
                </label>
                <button type="submit" class="fb__apply">{{ $t('catalogo.filtros.aplicar') }}</button>
              </form>
            </div>
          </Transition>
        </div>
      </div>

      <div class="fb__end">
        <div class="fb__item fb__item--sort">
          <button
            :ref="(el) => { disparadores.sort = el; }"
            type="button"
            class="fb__trigger fb__trigger--sort"
            aria-haspopup="menu"
            :aria-expanded="abierto === 'sort'"
            aria-controls="fb-pop-sort"
            @click="alternar('sort')"
          >
            <span class="fb__sort-label">{{ $t('catalogo.filtros.ordenar') }}</span>
            {{ etiquetaOrden }}
            <i aria-hidden="true" class="pi pi-chevron-down fb__chev"></i>
          </button>

          <Transition name="fb-pop">
            <div v-if="abierto === 'sort'" id="fb-pop-sort" class="fb__pop fb__pop--end" role="menu"
              :aria-label="$t('catalogo.filtros.ordenarPor')" @keydown.esc.stop="cerrar(true)" @keydown="moverEnMenu">
              <button
                v-for="op in opcionesDeOrden"
                :key="op.value"
                type="button"
                role="menuitemradio"
                class="fb__option"
                :aria-checked="filters.ordering === op.value"
                @click="elegirOrden(op.value)"
              >
                <span class="fb__tick" aria-hidden="true"><i class="pi pi-check"></i></span>
                {{ op.label }}
              </button>
            </div>
          </Transition>
        </div>

        <slot />
      </div>
    </div>

    <!-- filtros aplicados: cada uno se quita por separado -->
    <ul v-if="fichas.length" class="fb__tokens" :aria-label="$t('catalogo.filtros.aplicados')">
      <li v-for="ficha in fichas" :key="ficha.clave">
        <button type="button" class="fb__token" :aria-label="$t('catalogo.filtros.quitarFiltro', { filtro: ficha.label })" @click="quitarFicha(ficha)">
          {{ ficha.label }}
          <i aria-hidden="true" class="pi pi-times"></i>
        </button>
      </li>
      <li>
        <button type="button" class="fb__clear" @click="$emit('clear')">{{ $t('catalogo.filtros.limpiarTodo') }}</button>
      </li>
    </ul>
  </div>
</template>

<script>
// Barra de filtros del catalogo, al estilo de las colecciones de museo:
// cada grupo (genero, plataforma, año) abre su desplegable y el orden va
// al otro extremo. Los cambios se aplican solos (con una pequeña espera
// para agrupar varios clics) y lo aplicado queda como fichas que se
// quitan una a una. El padre es la fuente de verdad: recibe "filters" y
// recibe de vuelta el objeto completo con @apply.
import { cerrarConAtras } from '../../utils/atras.js';
import { t } from '../../i18n';

var ESPERA_MS = 450;
var GENEROS = [
  ['action', 'action'], ['adventure', 'adventure'], ['role-playing-games-rpg', 'rpg'],
  ['shooter', 'shooter'], ['strategy', 'strategy'], ['simulation', 'simulation'],
  ['puzzle', 'puzzle'], ['sports', 'sports'], ['racing', 'racing'], ['indie', 'indie'],
  ['casual', 'casual'], ['arcade', 'arcade'], ['fighting', 'fighting'], ['platformer', 'platformer']
];

export default {
  name: 'FilterPanel',

  props: {
    filters: {
      type: Object,
      required: true
    }
  },

  emits: ['apply', 'clear'],

  data() {
    return {
      abierto: null,
      anioActual: new Date().getFullYear(),
      anioDesde: '',
      anioHasta: '',
      // seleccion en curso mientras corre la espera
      generos: [],
      plataformas: [],

      // "value" es el id numerico de plataforma en RAWG
      opcionesDePlataforma: [
        { value: '4', label: 'PC' },
        { value: '187', label: 'PlayStation 5' },
        { value: '18', label: 'PlayStation 4' },
        { value: '186', label: 'Xbox Series X/S' },
        { value: '1', label: 'Xbox One' },
        { value: '7', label: 'Nintendo Switch' },
        { value: '3', label: 'iOS' },
        { value: '21', label: 'Android' }
      ]
    };
  },

  computed: {
    opcionesDeOrden() {
      return [
        { value: '', label: t('catalogo.filtros.orden.relevancia') },
        { value: '-rating', label: t('catalogo.filtros.orden.valorados') },
        { value: '-metacritic', label: t('catalogo.filtros.orden.metacritic') },
        { value: '-released', label: t('catalogo.filtros.orden.recientes') },
        { value: 'released', label: t('catalogo.filtros.orden.antiguos') },
        { value: 'name', label: t('catalogo.filtros.orden.nombreAZ') },
        { value: '-added', label: t('catalogo.filtros.orden.populares') }
      ];
    },

    // "value" son los slugs que usa RAWG; el nombre cambia con el idioma
    opcionesDeGenero() {
      return GENEROS.map(function (g) {
        return { value: g[0], label: t('catalogo.filtros.generos.' + g[1]) };
      });
    },

    grupos() {
      return [
        { id: 'genre', titulo: t('catalogo.filtros.genero'), opciones: this.opcionesDeGenero, seleccion: this.generos, cuenta: this.generos.length },
        { id: 'platform', titulo: t('catalogo.filtros.plataforma'), opciones: this.opcionesDePlataforma, seleccion: this.plataformas, cuenta: this.plataformas.length },
        { id: 'year', titulo: t('catalogo.filtros.anio'), opciones: [], seleccion: [], cuenta: (this.filters.dateFrom || this.filters.dateTo) ? 1 : 0 }
      ];
    },

    etiquetaOrden() {
      var actual = this.filters.ordering || '';
      var op = this.opcionesDeOrden.find(function (o) { return o.value === actual; });
      if (op) return op.label;
      // ordenes que solo llegan desde la cabecera de la lista
      var otros = { metacritic: 'metacriticBajo', '-name': 'nombreZA' };
      return t('catalogo.filtros.orden.' + (otros[actual] || 'relevancia'));
    },

    fichas() {
      var lista = [];
      var self = this;
      this.filters.genres.forEach(function (v) {
        var op = self.opcionesDeGenero.find(function (o) { return o.value === v; });
        lista.push({ clave: 'g-' + v, tipo: 'genre', valor: v, label: op ? op.label : v });
      });
      this.filters.platforms.forEach(function (v) {
        var op = self.opcionesDePlataforma.find(function (o) { return o.value === v; });
        lista.push({ clave: 'p-' + v, tipo: 'platform', valor: v, label: op ? op.label : v });
      });
      if (this.filters.dateFrom || this.filters.dateTo) {
        var desde = this.filters.dateFrom;
        var hasta = this.filters.dateTo;
        var texto = this.filters.dateFrom && !this.filters.dateTo ? t('catalogo.filtros.desdeAnio', { anio: desde })
          : !this.filters.dateFrom ? t('catalogo.filtros.hastaAnio', { anio: hasta })
          : desde + '–' + hasta;
        lista.push({ clave: 'y', tipo: 'year', label: texto });
      }
      return lista;
    }
  },

  watch: {
    filters: {
      immediate: true,
      deep: true,
      handler(f) {
        this.generos = f.genres.slice();
        this.plataformas = f.platforms.slice();
        this.anioDesde = f.dateFrom || '';
        this.anioHasta = f.dateTo || '';
      }
    }
  },

  created() {
    cerrarConAtras(() => this.abierto, () => this.cerrar(false));
    // botones que abren cada desplegable, para devolverles el foco;
    // fuera de data porque no necesitan ser reactivos
    this.disparadores = {};
  },

  mounted() {
    document.addEventListener('mousedown', this.cerrarSiFuera);
  },

  beforeUnmount() {
    document.removeEventListener('mousedown', this.cerrarSiFuera);
    clearTimeout(this._espera);
  },

  methods: {
    alternar(id) {
      this.abierto = this.abierto === id ? null : id;
      if (this.abierto) {
        this.$nextTick(this.enfocarPrimero);
      }
    },

    enfocarPrimero() {
      var pop = this.$refs.raiz && this.$refs.raiz.querySelector('.fb__pop');
      if (!pop) return;
      var primero = pop.querySelector('[aria-checked="true"]') || pop.querySelector('input, button');
      if (primero) primero.focus();
    },

    cerrar(devolverFoco) {
      var id = this.abierto;
      this.abierto = null;
      this.emitirYa();
      if (devolverFoco && id && this.disparadores[id]) {
        this.disparadores[id].focus();
      }
    },

    cerrarSiFuera(evento) {
      if (this.abierto && this.$refs.raiz && !this.$refs.raiz.contains(evento.target)) {
        this.cerrar(false);
      }
    },

    // flechas arriba y abajo dentro del menu de orden
    moverEnMenu(e) {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      var items = Array.prototype.slice.call(e.currentTarget.querySelectorAll('[role="menuitemradio"]'));
      var i = items.indexOf(document.activeElement);
      var siguiente = e.key === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
      items[siguiente].focus();
    },

    alternarOpcion(grupo, valor) {
      var lista = grupo === 'genre' ? this.generos : this.plataformas;
      var i = lista.indexOf(valor);
      if (i === -1) {
        lista.push(valor);
      } else {
        lista.splice(i, 1);
      }
      this.programarEmision();
    },

    programarEmision() {
      clearTimeout(this._espera);
      this._espera = setTimeout(this.emitirYa, ESPERA_MS);
    },

    // emite solo si la seleccion difiere de lo aplicado
    emitirYa() {
      clearTimeout(this._espera);
      var igual = function (a, b) {
        return a.length === b.length && a.every(function (x) { return b.includes(x); });
      };
      if (igual(this.generos, this.filters.genres) && igual(this.plataformas, this.filters.platforms)) {
        return;
      }
      this.emitir({ genres: this.generos.slice(), platforms: this.plataformas.slice() });
    },

    emitir(cambios) {
      this.$emit('apply', Object.assign({
        ordering: this.filters.ordering,
        genres: this.filters.genres.slice(),
        platforms: this.filters.platforms.slice(),
        dateFrom: this.filters.dateFrom,
        dateTo: this.filters.dateTo
      }, cambios));
    },

    aplicarAnios() {
      var desde = this.anioDesde || '';
      var hasta = this.anioHasta || '';
      // si vienen al reves se ordenan en lugar de devolver cero juegos
      if (desde && hasta && desde > hasta) {
        var t = desde; desde = hasta; hasta = t;
      }
      this.abierto = null;
      this.emitir({ dateFrom: desde, dateTo: hasta });
      if (this.disparadores.year) this.disparadores.year.focus();
    },

    elegirOrden(valor) {
      this.abierto = null;
      if (this.disparadores.sort) this.disparadores.sort.focus();
      if (valor !== this.filters.ordering) {
        this.emitir({ ordering: valor });
      }
    },

    quitarFicha(ficha) {
      if (ficha.tipo === 'genre') {
        this.emitir({ genres: this.filters.genres.filter(function (v) { return v !== ficha.valor; }) });
      } else if (ficha.tipo === 'platform') {
        this.emitir({ platforms: this.filters.platforms.filter(function (v) { return v !== ficha.valor; }) });
      } else {
        this.emitir({ dateFrom: '', dateTo: '' });
      }
    }
  }
};
</script>

<style scoped src="./FilterPanel.css"></style>
