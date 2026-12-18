import { estadoAutenticacion } from '../store/autenticacion';
import { notificaciones } from '../store/notificaciones';
import { eliminarMiCuenta } from '../services/user_service';
import { mensajeDeError } from '../utils/mensajeError.js';


export default {

  data() {
    return {
      headerSearch: '',
      buscadorAbierto: false,
      menuAbierto: false,
      tema: localStorage.getItem('tema') || 'dark',
      confirmEliminarAbierto: false,
      confirmTexto: '',
      eliminandoCuenta: false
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

    cambiarTema() {
      if (this.tema === 'light') {
        this.tema = 'dark';
      } else {
        this.tema = 'light';
      }

      this.aplicarTema();
      localStorage.setItem('tema', this.tema);
    },

    enviarBusquedaCabecera() {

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
        if (this.$refs.buscadorInput) this.$refs.buscadorInput.focus();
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
      estadoAutenticacion.cerrarSesion();
      this.$router.push("/login");
      notificaciones.success("You've signed out successfully.", { title: "Goodbye" });
    },

    irAModeracion() {
      this.menuAbierto = false;
      this.$router.push('/admin/comments');
    },

    abrirConfirmEliminar() {
      // el foco vuelve al boton de la cuenta al cerrar (el menu desaparece)
      this.focoAntesDelModal = this.$refs.userMenuBtn || document.activeElement;
      this.menuAbierto = false;
      this.confirmTexto = '';
      this.confirmEliminarAbierto = true;
      this.$nextTick(() => {
        if (this.$refs.confirmInput) this.$refs.confirmInput.focus();
      });
    },

    cerrarConfirmEliminar() {
      if (this.eliminandoCuenta) {
        return;
      }
      this.confirmEliminarAbierto = false;
      this.confirmTexto = '';
      if (this.focoAntesDelModal && this.focoAntesDelModal.focus) {
        this.focoAntesDelModal.focus();
      }
    },

    async confirmarEliminarCuenta() {

      if (this.confirmTexto !== 'DELETE' || this.eliminandoCuenta) {
        return;
      }

      this.eliminandoCuenta = true;

      try {

        await eliminarMiCuenta();

        this.confirmEliminarAbierto = false;
        estadoAutenticacion.cerrarSesion();
        this.$router.push("/login");

        notificaciones.success("Your account has been permanently deleted.", {
          title: "Account deleted"
        });

      } catch (error) {

        console.error('Error al eliminar la cuenta:', error);

        var mensaje = mensajeDeError(error, "Account wasn't deleted. Check your connection and try again.");

        notificaciones.error(mensaje, { title: "Error" });

      } finally {
        this.eliminandoCuenta = false;
      }
    },

    // Escape cierra lo que este abierto, de dentro hacia fuera, y devuelve
    // el foco a quien lo abrio
    manejarTeclado(e) {
      if (e.key !== 'Escape') return;
      if (this.confirmEliminarAbierto) {
        this.cerrarConfirmEliminar();
      } else if (this.menuAbierto) {
        this.menuAbierto = false;
        if (this.$refs.userMenuBtn) this.$refs.userMenuBtn.focus();
      }
    },

    manejarClicFuera(e) {
      if (this.$refs.userMenuRef && !this.$refs.userMenuRef.contains(e.target)) {
        this.menuAbierto = false;
      }
    }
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
    this.vigilarCabecera();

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
  }
};
