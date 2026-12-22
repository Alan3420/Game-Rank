// Indice lateral de las paginas legales (terminos y privacidad). El
// componente define "secciones" ({ id, num, titulo }) y este mixin subraya
// la que se esta leyendo y hace el salto suave al pulsar en el indice.
export default {
  data() {
    return {
      seccionActiva: '',
      cuadroPendiente: 0,
      observadorTamano: null
    };
  },

  mounted() {
    var self = this;
    this.seccionActiva = this.secciones[0].id;

    // Antes habia un IntersectionObserver, pero solo avisa al cruzar su
    // banda: si el scroll terminaba con la seccion dentro de la banda y sin
    // pasar el limite, el indice se quedaba en la anterior. Recalculamos en
    // cada scroll, como mucho una vez por fotograma
    window.addEventListener('scroll', this.programarCalculo, { passive: true });

    this.$nextTick(function () {
      self.alIntersectar();

      // Si la maqueta cambia de alto (fuentes, transicion de ruta) las
      // secciones se mueven sin que haya scroll: recalculamos igualmente
      self.observarArticulo();
    });
  },

  // al cambiar de idioma el articulo es otro elemento: se vigila el nuevo
  watch: {
    '$idioma.actual'() {
      this.$nextTick(function () {
        this.observarArticulo();
        this.programarCalculo();
      });
    }
  },

  beforeUnmount() {
    window.removeEventListener('scroll', this.programarCalculo);
    cancelAnimationFrame(this.cuadroPendiente);
    if (this.observadorTamano) {
      this.observadorTamano.disconnect();
    }
  },

  methods: {
    observarArticulo() {
      if (this.observadorTamano) this.observadorTamano.disconnect();
      var articulo = this.$el.querySelector('.terminos-content');
      if (articulo && window.ResizeObserver) {
        this.observadorTamano = new ResizeObserver(this.programarCalculo);
        this.observadorTamano.observe(articulo);
      }
    },

    desplazarASeccion(id) {
      var el = document.getElementById(id);
      if (el) {
        var reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        el.scrollIntoView({ behavior: reducir ? 'auto' : 'smooth', block: 'start' });
      }
    },

    programarCalculo() {
      if (this.cuadroPendiente) return;
      var self = this;
      this.cuadroPendiente = requestAnimationFrame(function () {
        self.cuadroPendiente = 0;
        self.alIntersectar();
      });
    },

    // La activa es la ultima seccion cuyo inicio ya ha pasado el 35%
    // superior de la ventana; al llegar al final de la pagina, la ultima
    alIntersectar() {
      var limite = window.innerHeight * 0.35;
      var activa = this.secciones[0].id;
      for (var i = 0; i < this.secciones.length; i++) {
        var el = document.getElementById(this.secciones[i].id);
        if (el && el.getBoundingClientRect().top <= limite) {
          activa = this.secciones[i].id;
        }
      }
      var raiz = document.documentElement;
      if (raiz.scrollTop > 0 && window.innerHeight + raiz.scrollTop >= raiz.scrollHeight - 2) {
        activa = this.secciones[this.secciones.length - 1].id;
      }
      this.seccionActiva = activa;
    }
  }
};
