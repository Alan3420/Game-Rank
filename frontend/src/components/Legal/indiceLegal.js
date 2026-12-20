// Indice lateral de las paginas legales (terminos y privacidad). El
// componente define "secciones" ({ id, num, titulo }) y este mixin subraya
// la que se esta leyendo y hace el salto suave al pulsar en el indice.
export default {
  data() {
    return {
      seccionActiva: '',
      observador: null,
      observadorTamano: null
    };
  },

  mounted() {
    var self = this;
    this.seccionActiva = this.secciones[0].id;

    // La "ventana" de deteccion se reduce al tercio superior, para que la
    // seccion activa sea la que esta cerca de la parte alta y no la que
    // asoma por debajo
    this.observador = new IntersectionObserver(this.alIntersectar, {
      rootMargin: '-30% 0px -60% 0px'
    });

    this.$nextTick(function () {
      for (var i = 0; i < self.secciones.length; i++) {
        var el = document.getElementById(self.secciones[i].id);
        if (el) {
          self.observador.observe(el);
        }
      }

      // Si la maqueta cambia de alto (fuentes, transicion de ruta) las
      // secciones se mueven sin cruzar la banda: recalculamos igualmente
      var articulo = self.$el.querySelector('.terminos-content');
      if (articulo && window.ResizeObserver) {
        self.observadorTamano = new ResizeObserver(self.alIntersectar);
        self.observadorTamano.observe(articulo);
      }
    });
  },

  beforeUnmount() {
    if (this.observador) {
      this.observador.disconnect();
    }
    if (this.observadorTamano) {
      this.observadorTamano.disconnect();
    }
  },

  methods: {
    desplazarASeccion(id) {
      var el = document.getElementById(id);
      if (el) {
        var reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        el.scrollIntoView({ behavior: reducir ? 'auto' : 'smooth', block: 'start' });
      }
    },

    // No nos fiamos solo de las entradas del observador: al cargar, con la
    // maqueta sin asentar, entran varias a la vez. La activa es la ultima
    // seccion cuyo inicio ya ha pasado el 35% superior de la ventana
    alIntersectar() {
      var limite = window.innerHeight * 0.35;
      var activa = this.secciones[0].id;
      for (var i = 0; i < this.secciones.length; i++) {
        var el = document.getElementById(this.secciones[i].id);
        if (el && el.getBoundingClientRect().top <= limite) {
          activa = this.secciones[i].id;
        }
      }
      this.seccionActiva = activa;
    }
  }
};
