<template>
  <img
    :src="imagenActual"
    :alt="alt === null ? $t('varios.imagen') : alt"
    :class="imageClass"
    :width="width"
    :height="height"
    :loading="eager ? 'eager' : 'lazy'"
    :fetchpriority="eager ? 'high' : null"
    decoding="async"
    @load="alCargar"
    @error="cuandoFallaLaImagen"
  />
</template>

<script>
// Imagen con fallback. Si la URL pasada en "src" falla al cargar (404, CORS,
// etc.) cambia automaticamente al SVG placeholder. Asi evitamos cards
// rotas en el catalogo cuando RAWG no devuelve imagen valida.
//
// La que llega de la red aparece con un fundido en vez de saltar sobre el
// hueco: hasta ese momento no habia nada que ver, asi que arranca de cero sin
// ocultar nada antes. La que sale de cache (llega en menos de 120 ms, tambien
// las "lazy" al volver a una pagina) se ve sin mas. Las "eager" tampoco se
// funden (son las principales de cada vista), ni nada mientras viaja una
// caratula. Va por WAAPI: no compite con las clases ni animaciones de la vista.
import placeholder from '../../assets/game-placeholder.svg';
import { imagenRawg } from '../../utils/rawgImagen.js';

const DE_CACHE_MS = 120;
const FUNDIDO_MS = 240; // --gd-t-capa

export default {
  name: 'GameImage',

  props: {
    src: {
      type: String,
      default: null
    },
    alt: {
      type: String,
      default: null
    },
    imageClass: {
      type: String,
      default: ''
    },
    // Dimensiones intrinsecas para reservar el hueco y evitar saltos de
    // layout (CLS). El tamano real lo sigue mandando el CSS.
    width: {
      type: [Number, String],
      default: 640
    },
    height: {
      type: [Number, String],
      default: 360
    },
    // Imagenes visibles al cargar (hero del detalle): sin lazy y con prioridad
    eager: {
      type: Boolean,
      default: false
    },
    // Tamano que se pide a RAWG: 'crop', 'thumb', 'wide' o nada (original)
    variant: {
      type: String,
      default: null
    }
  },

  data() {
    var imagenInicial = '';
    if (this.src) {
      imagenInicial = imagenRawg(this.src, this.variant);
    } else {
      imagenInicial = placeholder;
    }

    return {
      imagenActual: imagenInicial,
      imagenPorDefecto: placeholder
    };
  },

  watch: {
    // Si el padre cambia el "src" (por ejemplo al navegar a otro juego)
    // reseteamos la imagen para intentar la nueva URL.
    src(nuevoValor) {
      if (nuevoValor) {
        this.imagenActual = imagenRawg(nuevoValor, this.variant);
      }
    },

    imagenActual() {
      this.$nextTick(this.esperar);
    }
  },

  mounted() {
    this.esperar();
  },

  methods: {
    // desde cuando se espera esta imagen; null si ya estaba al montarse
    esperar() {
      var img = this.$el;
      this.pedidaEn = img && img.complete && img.naturalWidth ? null : performance.now();
    },

    alCargar() {
      var desde = this.pedidaEn;
      this.pedidaEn = null;
      if (desde == null || this.eager || performance.now() - desde < DE_CACHE_MS) return;
      if (document.documentElement.classList.contains('obra-viaja')) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      // en el mismo evento de carga: el primer fotograma que la pinta ya es el 0
      this.$el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FUNDIDO_MS, easing: 'ease-out' });
    },

    // Listener del evento "error" de la etiqueta <img>. Solo cambiamos al
    // placeholder si no estabamos ya en el, para evitar bucles infinitos
    // en el caso (raro) de que el propio placeholder fallara.
    cuandoFallaLaImagen() {
      if (this.imagenActual !== this.imagenPorDefecto) {
        this.imagenActual = this.imagenPorDefecto;
      }
    }
  }
};
</script>
