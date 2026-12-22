import { cerrarConAtras } from '../utils/atras.js';
import { estadoAutenticacion } from '../store/autenticacion';
import { notificaciones } from '../store/notificaciones';
import { despedirse } from '../store/despedida.js';
import { prepararOnda, cargarInterruptor, lanzarOnda, CARGA_MS } from './ondaTema.js';
import { apurarIdioma } from '../i18n/transicion.js';

import { reactive } from 'vue';
import { useSugerencias } from '../components/Buscador/useSugerencias.js';
import { quietoAlEscribir } from '../utils/quietoAlEscribir.js';

const MOVIL = '(max-width: 760px)';


// Chrome recorta la foto de un elemento muy alto y deja fuera lo que queda
// lejos de la pantalla. Lo que no se ve se fotografia por eso en bloques de
// como mucho pantalla y media, cada uno entero.
// El toque que pliega el buscador movil no pulsa lo que hay debajo: se traga
// el clic que viene detras. Se suelta al levantar el dedo aunque no llegue clic
function tragarClic() {
  var tragar = function (e) {
    e.preventDefault();
    e.stopPropagation();
    soltar();
  };
  var alSoltar = function () { setTimeout(soltar, 0); };
  var soltar = function () {
    document.removeEventListener('click', tragar, true);
    document.removeEventListener('mouseup', alSoltar, true);
  };
  document.addEventListener('click', tragar, true);
  document.addEventListener('mouseup', alSoltar, true);
}

function bloquesLejanos(raiz) {
  const alto = window.innerHeight;
  return Array.from(raiz.children).flatMap((el) => {
    const r = el.getBoundingClientRect();
    if (!r.height) return [];
    const fuera = r.top > alto || r.bottom < 0;
    if (r.height > alto * 1.5 && el.children.length) return bloquesLejanos(el);
    return fuera ? [el] : [];
  });
}

// sugerencias del buscador de la cabecera. App.vue las monta en su setup()
// (los mixins no heredan setup); reactive: la plantilla las lee sin .value
export function sugerenciasCabecera() {
  return { sug: reactive(useSugerencias()) };
}

export default {

  data() {
    return {
      headerSearch: '',
      sugerenciasDesplegadas: false,
      esMovil: window.matchMedia(MOVIL).matches,
      buscadorAbierto: false,
      menuAbierto: false,
      tema: localStorage.getItem('tema') || 'dark',
      cambiandoTema: false
    };
  },

  computed: {

    esAdministrador() {
      if (!estadoAutenticacion.usuario) {
        return false;
      }
      if (estadoAutenticacion.usuario.role === 'admin') {
        return true;
      }
      return false;
    },

    estadoAutenticacion() {
      return estadoAutenticacion;
    },

    // en el movil solo con la franja del buscador abierta
    sugerenciasAbiertas() {
      if (!this.sugerenciasDesplegadas || (this.esMovil && !this.buscadorAbierto)) return false;
      if (this.headerSearch.trim().length < 2) return false;
      return this.sug.resultados.length > 0 || this.sug.vacio || this.sug.fallo;
    },

    // desde una ficha o una galeria, iniciar sesion devuelve a ella
    enlaceAcceso() {
      if (!this.$route.meta.conVuelta) return '/login';
      return { path: '/login', query: { redirect: this.$route.fullPath } };
    }
  },

  methods: {

    // Ademas del atributo actualizamos theme-color para que la barra del
    // navegador movil coincida con el fondo del tema
    aplicarTema() {
      document.documentElement.setAttribute('data-theme', this.tema);
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) {
        meta.setAttribute('content', this.tema === 'dark' ? '#15120F' : '#F4F2EE');
      }
    },

    // cambiar de tema es encender o apagar las luces de la sala. Al apagar, el
    // interruptor se traga la luz como un agujero negro; al encender se
    // sobrecarga y salta, y el tema nuevo se extiende desde el interruptor (el boton pulsado) en un
    // circulo de borde difuminado, con la View Transitions API
    async cambiarTema(evento) {
      if (this.cambiandoTema) return;
      const siguiente = this.tema === 'light' ? 'dark' : 'light';
      const aplicar = () => {
        this.tema = siguiente;
        this.aplicarTema();
        localStorage.setItem('tema', siguiente);
      };

      const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!document.startViewTransition || !CSS.supports('view-transition-class', 'tema-foto') || quieto) {
        aplicar();
        return;
      }

      // en el menu la energia se junta en el icono, no en toda la fila
      const boton = evento.currentTarget;
      const foco = boton.classList.contains('sh-theme') ? boton : boton.querySelector('.pi');
      const caja = foco.getBoundingClientRect();
      const x = caja.left + caja.width / 2;
      const y = caja.top + caja.height / 2;
      // hasta la esquina mas lejana, para cubrir toda la pantalla
      const radio = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

      const raiz = document.documentElement;
      raiz.style.setProperty('--tema-x', x + 'px');
      raiz.style.setProperty('--tema-y', y + 'px');
      raiz.style.setProperty('--tema-r', Math.ceil(radio) + 'px');

      this.cambiandoTema = true;
      const tipo = siguiente === 'dark' ? 'pozo' : 'impacto';
      // un cambio de idioma a medias se acelera y acaba mientras carga el boton
      apurarIdioma(CARGA_MS - 60);
      const efecto = await cargarInterruptor(foco, tipo);
      // y si se ha pedido durante la carga, se le deja acabar antes de la foto
      await apurarIdioma(240);

      // la View Transition pinta la pagina anterior como una foto fija: un
      // video que esta sonando se veria congelado hasta que llega el circulo.
      // Los bloques con video en marcha se capturan aparte y en vivo (cambian
      // de tema al instante), igual que lo que flota fijo sobre la pagina y
      // que la sala de la Home ("siempre"), cuyas piezas se mueven cada una por
      // su lado con el scroll.
      const vivos = Array.from(document.querySelectorAll('[data-tema-vivo], [data-tema-fijo]')).filter((el) => {
        const r = el.getBoundingClientRect();
        const visible = r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
        return visible && (el.matches('[data-tema-fijo], [data-tema-vivo="siempre"]') || Array.from(el.querySelectorAll('video')).some((v) => !v.paused));
      });
      // La foto de la raiz solo abarca la pantalla. El contenido se fotografia
      // aparte (clase tema-foto en tema.css), tambien lo que no se ve, para que lo que el scroll descubra siga en el tema
      // anterior hasta que le llegue el cambio. El nombre se quita al cambiar
      // el DOM: la pagina nueva va toda junta.
      // Las piezas que se mueven a su aire ([data-tema-foto]) van siempre solas.
      const principal = document.querySelector('main');
      const fotos = Array.from(new Set([principal, document.querySelector('.sh-foot'),
        ...document.querySelectorAll('[data-tema-foto]'), ...bloquesLejanos(principal).slice(0, 40)]))
        .map((el) => ({ el, guia: el.querySelector(':scope [data-tema-ancla]') || el }));
      fotos[0].guia = principal;
      fotos.forEach(({ el }, i) => {
        el.style.viewTransitionName = 'tema-pagina-' + i;
        el.style.viewTransitionClass = 'tema-foto';
      });
      const hoja = document.createElement('style');
      hoja.textContent = vivos.map((el, i) => {
        const nombre = 'tema-vivo-' + i;
        el.style.viewTransitionName = nombre;
        return '::view-transition-group(' + nombre + '),::view-transition-new(' + nombre + '){animation:none;mix-blend-mode:normal}'
          + '::view-transition-old(' + nombre + '){display:none}';
      }).join('');
      document.head.appendChild(hoja);
      // la cabecera va aparte porque no se mueve con el scroll, y por encima
      // de los bloques que le pasan por debajo
      const cabecera = document.querySelector('.sh-top');
      cabecera.style.viewTransitionName = 'tema-cabecera';
      const nombrados = [...vivos, cabecera];

      // se puede hacer scroll mientras dura: cada foto se mueve lo mismo que su
      // elemento (o que su [data-tema-ancla], en la sala que encoge la obra),
      // para que no se vean dos a la vez. tema.css usa --tema-dx, --tema-dy y
      // --tema-escala, y --tema-px y --tema-py: donde empezaba la foto.
      let cuadro = 0;
      const prepararFotos = () => {
        const cajas = fotos.map(({ el, guia }) => [el.getBoundingClientRect(), guia.getBoundingClientRect()]);
        fotos.forEach((foto, i) => {
          const [caja, partida] = cajas[i];
          foto.partida = partida;
          const n = hoja.sheet.insertRule('::view-transition-old(tema-pagina-' + i + '){--tema-px:' + caja.left + 'px;--tema-py:' + caja.top + 'px}', hoja.sheet.cssRules.length);
          foto.regla = hoja.sheet.cssRules[n].style;
          foto.el.style.viewTransitionName = foto.el.style.viewTransitionClass = '';
        });
      };
      const seguirPagina = () => {
        const cajas = fotos.map(({ guia }) => guia.getBoundingClientRect());
        fotos.forEach((foto, i) => {
          const { partida, regla } = foto;
          const ahora = cajas[i];
          if (!ahora.width || !partida.width) return;
          const escala = ahora.width / partida.width;
          const dx = ahora.left - partida.left * escala;
          const dy = ahora.top - partida.top * escala;
          const huella = dx + ' ' + dy + ' ' + escala;
          if (huella === foto.huella) return;
          foto.huella = huella;
          regla.setProperty('--tema-dx', dx + 'px');
          regla.setProperty('--tema-dy', dy + 'px');
          regla.setProperty('--tema-escala', escala);
        });
        cuadro = requestAnimationFrame(seguirPagina);
      };

      raiz.classList.add('tema-cambiando', 'tema-capturando', 'tema-' + tipo);

      const transicion = document.startViewTransition(async () => {
        prepararFotos();
        raiz.classList.remove('tema-capturando');
        seguirPagina();
        aplicar();
        await this.$nextTick();
      });
      let pararOnda = null;
      transicion.ready.then(() => {
        efecto.soltar();
        // lo que flota fijo no se deforma: es pequeño y tiene fondo transparente
        pararOnda = lanzarOnda(tipo, x, y, radio, nombrados.filter((el) => !el.hasAttribute('data-tema-fijo')));
      }, () => {});
      transicion.finished.finally(() => {
        if (pararOnda) pararOnda();
        efecto.quitar();
        this.cambiandoTema = false;
        raiz.classList.remove('tema-cambiando', 'tema-capturando', 'tema-' + tipo);
        fotos.map((foto) => foto.el).concat(nombrados).forEach((el) => { el.style.viewTransitionName = el.style.viewTransitionClass = ''; });
        hoja.remove();
        cancelAnimationFrame(cuadro);
      });
    },

    quietoAlEscribir,

    pedirSugerencias() {
      this.sugerenciasDesplegadas = true;
      this.sug.pedir(this.headerSearch);
    },

    // total de opciones navegables: los juegos y la fila "ver todos"
    moverSugerencia(paso) {
      if (!this.sugerenciasAbiertas) {
        this.sugerenciasDesplegadas = true;
        return;
      }
      this.sug.mover(paso, this.sug.resultados.length ? this.sug.resultados.length + 1 : 0);
    },

    introBuscador(e) {
      if (!this.sugerenciasAbiertas || this.sug.activo < 0) return;
      e.preventDefault();
      if (this.sug.activo < this.sug.resultados.length) this.irAJuego(this.sug.resultados[this.sug.activo]);
      else this.enviarBusquedaCabecera();
    },

    escapeBuscador() {
      if (this.sugerenciasAbiertas) {
        this.sugerenciasDesplegadas = false;
        return;
      }
      this.cerrarBuscador(true);
    },

    irAJuego(juego) {
      this.headerSearch = '';
      this.sug.limpiar();
      this.sugerenciasDesplegadas = false;
      if (this.$refs.buscadorInput) this.$refs.buscadorInput.blur();
      this.cerrarBuscador(false);
      this.$router.push('/game/' + juego.id);
    },

    enviarBusquedaCabecera() {
      this.sugerenciasDesplegadas = false;
      this.sug.limpiar();

      var termino = this.headerSearch.trim();
      var consulta = {};

      if (termino) {
        consulta.q = termino;
      }

      this.$router.push({
        path: '/content/overview',
        query: consulta
      });
      this.cerrarBuscador(false);
    },

    alternarBuscador() {
      if (this.buscadorAbierto) {
        this.cerrarBuscador(true);
        return;
      }
      this.buscadorAbierto = true;
      this.menuAbierto = false;
      this.$nextTick(() => {
        if (this.$refs.buscadorInput) this.$refs.buscadorInput.focus({ preventScroll: true });
      });
    },

    cerrarBuscador(devolverFoco) {
      if (!this.buscadorAbierto) return;
      this.buscadorAbierto = false;
      if (devolverFoco && this.$refs.buscadorBtn) this.$refs.buscadorBtn.focus();
    },

    // El alto real de la cabecera (cambia en movil y al abrir el buscador)
    // queda en --sh-head para las vistas con partes fijas o a pantalla completa
    vigilarCabecera() {
      var cabecera = document.querySelector('.sh-top');
      if (!cabecera || !('ResizeObserver' in window)) return;
      this._cabecera = new ResizeObserver(function () {
        document.documentElement.style.setProperty('--sh-head', cabecera.offsetHeight + 'px');
      });
      this._cabecera.observe(cabecera);
    },

    manejarCierreSesion() {
      this.menuAbierto = false;
      // la galeria se apaga y detras aparece el acceso
      despedirse(this.$router, "/login");
    },

    irAModeracion() {
      this.menuAbierto = false;
      this.$router.push('/admin/comments');
    },

    // Escape cierra el menu y devuelve el foco a quien lo abrio
    manejarTeclado(e) {
      if (e.key !== 'Escape') return;
      if (this.menuAbierto) {
        this.menuAbierto = false;
        if (this.$refs.userMenuBtn) this.$refs.userMenuBtn.focus();
      }
    },

    manejarClicFuera(e) {
      if (this.$refs.userMenuRef && !this.$refs.userMenuRef.contains(e.target)) {
        this.menuAbierto = false;
      }
      // el buscador movil tapa el borde de arriba de la pagina: tocar fuera lo pliega
      var buscador = document.getElementById('sh-search');
      if (this.buscadorAbierto && buscador && !buscador.contains(e.target)
        && !(this.$refs.buscadorBtn && this.$refs.buscadorBtn.contains(e.target))) {
        // ese primer toque solo pliega: no abre lo de debajo ni le da el foco.
        // Lo que queda en la cabecera sigue respondiendo
        var cabecera = document.querySelector('.sh-top');
        if (window.matchMedia('(max-width: 760px)').matches && !(cabecera && cabecera.contains(e.target))) {
          e.preventDefault();
          tragarClic();
        }
        this.cerrarBuscador(false);
      }
    }
  },

  created() {
    cerrarConAtras(() => this.menuAbierto, () => { this.menuAbierto = false; });
    cerrarConAtras(() => this.buscadorAbierto, () => this.cerrarBuscador(false));
  },

  watch: {

    '$route.path'() {
      this.cerrarBuscador(false);
    },

    '$route.query.q'(valor) {
      if (valor) {
        this.headerSearch = valor;
      } else {
        this.headerSearch = '';
      }
    }
  },

  mounted() {

    // Aplicamos el tema enseguida para no tener un flashazo de tema claro
    // si el usuario tenia el oscuro guardado
    this.aplicarTema();

    document.addEventListener('mousedown', this.manejarClicFuera);
    document.addEventListener('keydown', this.manejarTeclado);
    this._movil = window.matchMedia(MOVIL);
    this._alCambiarMovil = (e) => { this.esMovil = e.matches; };
    this._movil.addEventListener('change', this._alCambiarMovil);
    this.vigilarCabecera();
    prepararOnda();

    estadoAutenticacion.restaurarSesion();

    // Si en una peticion anterior guardamos un aviso flash (por ejemplo
    // "sesion expirada" tras un 401) lo recogemos y lo mostramos ahora
    var flash = localStorage.getItem('flashNotificacion');
    if (flash) {
      localStorage.removeItem('flashNotificacion');

      try {
        var datos = JSON.parse(flash);
        var fn = null;
        if (datos.type === 'success') {
          fn = notificaciones.success;
        } else {
          fn = notificaciones.error;
        }
        fn(datos.message, { title: datos.title });
      } catch (error) {
      }
    }
  },

  unmounted() {
    if (this._cabecera) this._cabecera.disconnect();
    document.removeEventListener('mousedown', this.manejarClicFuera);
    document.removeEventListener('keydown', this.manejarTeclado);
    if (this._movil) this._movil.removeEventListener('change', this._alCambiarMovil);
  }
};
