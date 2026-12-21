import { estadoAutenticacion } from '../../store/autenticacion';
import { obtenerListaDeFavoritos, quitarDeFavoritos } from "../../services/favorites_area";
import { cambiarContrasena, actualizarUsuario, eliminarMiCuenta } from "../../services/user_service";
import { cambiarVisibilidad } from "../../services/jugador";
import { notificaciones } from '../../store/notificaciones';
import { confirmacion } from '../../store/confirmacion';
import { useRouter } from 'vue-router';
import { STATUS_META } from '../../utils/statusMeta.js';
import { obtenerMisComentarios } from '../../services/comment_services';
import { formatearFechaCorta } from '../../utils/formatoFecha.js';
import { mensajeDeError } from '../../utils/mensajeError.js';
import { mudarDeSala, soltarHueco } from '../../utils/mudanza.js';
import { prepararEntradas, contarHasta } from '../../utils/entradas.js';
import { arrastrarParaCerrar } from '../../utils/arrastreCierre.js';

// la galeria entra una vez por visita: al volver de una ficha ya esta colgada
var yaEntro = false;

function sinMovimiento() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export default {
  name: "perfil",

  data() {
    return {
      estadoAutenticacion: estadoAutenticacion,
      STATUS_META: STATUS_META,

      // Los favoritos traen ya su estado: con ellos se cuelgan las salas
      favoritos: [],
      favoritosLoading: true,
      remover: null,

      // Reseñas propias (el backend solo da el id del juego)
      misResenas: [],
      resenasLoading: true,
      verTodasResenas: false,

      // Panel lateral con los datos y opciones de la cuenta;
      // 'info', 'editar', 'contrasena' o 'eliminar' dentro del mismo panel
      panelCuenta: false,
      vistaPanel: 'info',
      // hacia donde se mueve el panel al cambiar de vista: 'adelante' o 'atras'
      sentidoPanel: 'adelante',

      formularioCambiarContraseña: {
        actual: '',
        nueva: '',
        confirmar: ''
      },
      errorCambiarContraseña: '',
      cambiandoContraseña: false,

      formularioEditar: {
        name: '',
        last_name: '',
        nickname: ''
      },
      errorEditar: '',
      guardandoEditar: false,

      guardandoVisibilidad: false,

      // hay que escribir DELETE para poder borrar la cuenta
      textoEliminar: '',
      errorEliminar: '',
      eliminandoCuenta: false,

      router: null,

      llega: !yaEntro && !sinMovimiento()
    };
  },

  computed: {

    nombreCompleto() {
      var u = estadoAutenticacion.usuario;
      return [u.name, u.last_name].filter(Boolean).join(' ') || (u.nickname ? '@' + u.nickname : 'Your gallery');
    },

    // Una sala por estado, en el orden en que se juega, y un almacen para
    // los favoritos que aun no tienen estado
    salas() {
      var textos = {
        jugando: { titulo: 'Playing', descripcion: 'What you are in the middle of.', vacia: 'Nothing on the wall. Set a game to playing and it hangs here.' },
        pendiente: { titulo: 'Pending', descripcion: 'Saved for later.', vacia: 'No games waiting. Mark one as pending to queue it.' },
        pausado: { titulo: 'Paused', descripcion: 'On hold for now.', vacia: 'Nothing on hold.' },
        completado: { titulo: 'Completed', descripcion: 'Finished, and yours to keep.', vacia: 'No finished games yet.' }
      };
      var orden = ['jugando', 'pendiente', 'pausado', 'completado'];
      var grupos = { sin: [] };
      orden.forEach(function (k) { grupos[k] = []; });
      this.favoritos.forEach(function (f) {
        (grupos[f.status] || grupos.sin).push(f);
      });
      var lista = orden.map(function (k) {
        return Object.assign({ clave: k, estado: k, juegos: grupos[k] }, textos[k]);
      });
      // el almacen solo aparece si hay algo esperando sala
      if (grupos.sin.length === 0) return lista;
      lista.push({
        clave: 'storage',
        estado: null,
        titulo: 'No status yet',
        descripcion: 'In your gallery, waiting for a room.',
        juegos: grupos.sin
      });
      return lista;
    },

    resumenSalas() {
      var partes = [];
      this.salas.forEach(function (sala) {
        if (sala.estado && sala.juegos.length) {
          partes.push(sala.juegos.length + ' ' + sala.titulo.toLowerCase());
        }
      });
      return partes.join(', ');
    },

    mediaResenas() {
      var notas = this.misResenas.filter(function (r) { return r.rating; }).map(function (r) { return r.rating; });
      if (!notas.length) return '';
      var media = notas.reduce(function (a, b) { return a + b; }, 0) / notas.length;
      return (Math.round(media * 10) / 10).toString();
    },

    resenasVisibles() {
      if (this.verTodasResenas) {
        return this.misResenas;
      }
      return this.misResenas.slice(0, 4);
    },

    tituloPanel() {
      if (this.vistaPanel === 'editar') {
        return 'Edit profile';
      }
      if (this.vistaPanel === 'contrasena') {
        return 'Change password';
      }
      if (this.vistaPanel === 'eliminar') {
        return 'Delete account';
      }
      return 'Account settings';
    },

    // mientras se guarda algo el panel no se cierra ni cambia de vista
    panelOcupado() {
      return this.guardandoEditar || this.cambiandoContraseña || this.eliminandoCuenta;
    },

    // Nombre de juego por id, a partir de los favoritos ya cargados;
    // evita pedir cada juego a RAWG
    nombrePorJuego() {
      var mapa = {};
      for (var i = 0; i < this.favoritos.length; i++) {
        mapa[this.favoritos[i].id] = this.favoritos[i].name;
      }
      return mapa;
    },

    esAdministrador() {
      if (!estadoAutenticacion.usuario) {
        return false;
      }
      if (estadoAutenticacion.usuario.role === 'admin') {
        return true;
      }
      return false;
    },

    // Set con los id de juego que ya estan en favoritos. Usar Set
    // permite preguntar ".has(id)" en O(1) desde el template.
    favoritosIds() {
      var ids = new Set();
      for (var i = 0; i < this.favoritos.length; i++) {
        ids.add(this.favoritos[i].id);
      }
      return ids;
    },

  },

  async mounted() {
    this.router = useRouter();
    var entrar = this.llega;
    yaEntro = true;
    this._entradas = [];

    await Promise.all([
      this.cargarFavoritos().then(() => { if (entrar) this.colgarSalas(); }),
      this.cargarResenas().then(() => { if (entrar) this.entrar('.pf-reviews-block, .pf-review'); })
    ]);
  },

  watch: {
    // se decide antes de pintar, a tiempo para el nombre de la transicion
    vistaPanel(nueva) {
      this.sentidoPanel = nueva === 'info' ? 'atras' : 'adelante';
    },

    // en el movil el panel se cierra arrastrandolo hacia su borde
    panelCuenta(abierto) {
      if (this._soltarArrastre) this._soltarArrastre();
      this._soltarArrastre = null;
      if (!abierto) return;
      this.$nextTick(() => {
        if (!this.$refs.cajon || !this.$refs.capaPanel) return;
        this._soltarArrastre = arrastrarParaCerrar(this.$refs.cajon, this.$refs.capaPanel,
          () => this.cerrarPanelCuenta(), () => !this.panelOcupado);
      });
    }
  },

  beforeUnmount() {
    if (this._soltarArrastre) this._soltarArrastre();
    (this._entradas || []).forEach(function (vigia) { vigia.disconnect(); });
  },

  methods: {

    async entrar(selector, alEntrar) {
      await this.$nextTick();
      if (!this.$el || !this.$el.querySelector) return;
      var vigia = prepararEntradas(this.$el, selector, alEntrar);
      if (vigia) this._entradas.push(vigia);
    },

    // Cada sala recibe su hilo de laton y sus obras se cuelgan una a una
    // mientras sube su contador; las cifras del resumen cuentan hasta la suya
    colgarSalas() {
      this.entrar('.pf-wall-text, .pf-room, .pf-wall > li, .pf-room__empty, .pf-empty', function (el, espera) {
        var cifras = [];
        // la media no cuenta: una nota que sube desde cero no dice nada
        if (el.classList.contains('pf-wall-text')) cifras = Array.from(el.querySelectorAll('strong')).filter(function (s) { return s.textContent.indexOf('.') === -1; });
        else if (el.classList.contains('pf-room')) cifras = el.querySelectorAll('.pf-room__n');
        cifras.forEach(function (cifra) { contarHasta(cifra, espera + 200); });
      });
    },

    formatearFecha(valor) {
      return formatearFechaCorta(valor);
    },

    async cargarResenas() {
      this.resenasLoading = true;
      try {
        var data = await obtenerMisComentarios();
        var lista = (data && data.comments) ? data.comments.slice() : [];
        // Las mas recientes primero
        lista.sort(function (a, b) {
          return new Date(b.date_of_update || b.date_of_comment) - new Date(a.date_of_update || a.date_of_comment);
        });
        this.misResenas = lista;
      } catch (error) {
        this.misResenas = [];
      } finally {
        this.resenasLoading = false;
      }
    },

    // la vista que se va ya no existe para el teclado ni el lector de pantalla
    apagarVista(el) {
      el.inert = true;
      el.setAttribute('aria-hidden', 'true');
    },

    enfocar(id) {
      this.$nextTick(function () {
        var el = document.getElementById(id);
        if (el) {
          el.focus();
        }
      });
    },

    abrirPanelCuenta() {
      this.vistaPanel = 'info';
      this.panelCuenta = true;
      this.enfocar('pf-panel-close');
    },

    cerrarPanelCuenta() {
      if (this.panelOcupado) {
        return;
      }
      this.panelCuenta = false;
      this.limpiarFormularios();
      this.enfocar('pf-settings-btn');
    },

    limpiarFormularios() {
      this.vistaPanel = 'info';
      this.errorEditar = '';
      this.errorEliminar = '';
      this.textoEliminar = '';
      this.errorCambiarContraseña = '';
      this.formularioCambiarContraseña = {
        actual: '',
        nueva: '',
        confirmar: ''
      };
    },

    // Vuelve a los datos de la cuenta y deja el foco en el boton de origen
    volverAInfo() {
      if (this.panelOcupado) {
        return;
      }
      var origenes = { editar: 'pf-edit-btn', contrasena: 'pf-pwd-btn', eliminar: 'pf-delete-btn' };
      var origen = origenes[this.vistaPanel];
      this.limpiarFormularios();
      this.enfocar(origen);
    },

    // True si el juego ya esta a la venta. Lo usamos para ocultar el
    // boton de estado en las cards de favoritos cuando el juego aun no
    // ha salido.
    juegoYaSalio(juego) {

      if (!juego || !juego.release_date) {
        return false;
      }

      var hoy = new Date();
      var anio = hoy.getFullYear();
      var mes = hoy.getMonth() + 1;
      var dia = hoy.getDate();

      var mesTexto = '';
      if (mes < 10) {
        mesTexto = '0' + mes;
      } else {
        mesTexto = '' + mes;
      }

      var diaTexto = '';
      if (dia < 10) {
        diaTexto = '0' + dia;
      } else {
        diaTexto = '' + dia;
      }

      var hoyIso = anio + '-' + mesTexto + '-' + diaTexto;
      return juego.release_date <= hoyIso;
    },

    // el interruptor se guarda al momento; si falla, vuelve a su sitio
    async alternarVisibilidad(evento) {
      var interruptor = evento.target;
      var publica = interruptor.checked;
      this.guardandoVisibilidad = true;
      try {
        await cambiarVisibilidad(publica);
        estadoAutenticacion.actualizarUsuario({ gallery_public: publica });
      } catch (error) {
        interruptor.checked = !publica;
        notificaciones.error("Your gallery's visibility wasn't changed. Check your connection and try again.", {
          title: "Not saved"
        });
      } finally {
        this.guardandoVisibilidad = false;
        // al desactivarse mientras guarda, el interruptor pierde el foco
        this.$nextTick(function () { interruptor.focus({ preventScroll: true }); });
      }
    },

    abrirEdicion() {
      var usuario = estadoAutenticacion.usuario;
      var datosIniciales = {
        name: '',
        last_name: '',
        nickname: ''
      };
      if (usuario) {
        if (usuario.name) {
          datosIniciales.name = usuario.name;
        }
        if (usuario.last_name) {
          datosIniciales.last_name = usuario.last_name;
        }
        if (usuario.nickname) {
          datosIniciales.nickname = usuario.nickname;
        }
      }
      this.formularioEditar = datosIniciales;

      this.errorEditar = '';
      this.vistaPanel = 'editar';
      this.enfocar('perfil-name');
    },

    abrirCambioContrasena() {
      this.errorCambiarContraseña = '';
      this.formularioCambiarContraseña = {
        actual: '',
        nueva: '',
        confirmar: ''
      };
      this.vistaPanel = 'contrasena';
      this.enfocar('pwd-actual');
    },

    abrirEliminarCuenta() {
      this.textoEliminar = '';
      this.errorEliminar = '';
      this.vistaPanel = 'eliminar';
      this.enfocar('pf-delete-confirm');
    },

    async eliminarCuenta() {
      if (this.textoEliminar !== 'DELETE' || this.eliminandoCuenta) {
        return;
      }

      this.eliminandoCuenta = true;
      this.errorEliminar = '';

      try {
        await eliminarMiCuenta();
        estadoAutenticacion.cerrarSesion();
        this.router.push('/login');
        notificaciones.success("Your account has been permanently deleted.", {
          title: "Account deleted"
        });

      } catch (error) {
        console.error('Error al eliminar la cuenta:', error);

        this.errorEliminar = mensajeDeError(error, "Account wasn't deleted. Check your connection and try again.");

      } finally {
        this.eliminandoCuenta = false;
      }
    },

    async guardarCambiosPerfil() {

      var name = this.formularioEditar.name;
      if (name) {
        name = name.trim();
      } else {
        name = '';
      }

      var last_name = this.formularioEditar.last_name;
      if (last_name) {
        last_name = last_name.trim();
      } else {
        last_name = '';
      }

      var nickname = this.formularioEditar.nickname;
      if (nickname) {
        nickname = nickname.trim();
      } else {
        nickname = '';
      }

      if (!name || !last_name) {
        this.errorEditar = 'First name and last name are required.';
        return;
      }

      if (name.length > 50 || last_name.length > 50) {
        this.errorEditar = 'Each field must have a maximum of 50 characters.';
        return;
      }

      if (nickname && !/^[a-zA-Z0-9_]{3,30}$/.test(nickname)) {
        this.errorEditar = 'Nickname can only contain letters, numbers and _ (min. 3, max. 30 characters).';
        return;
      }

      var usuarioActual = estadoAutenticacion.usuario;
      var nicknameActual = '';
      if (usuarioActual && usuarioActual.nickname) {
        nicknameActual = usuarioActual.nickname;
      }

      var sinCambios = false;
      if (usuarioActual &&
          name === usuarioActual.name &&
          last_name === usuarioActual.last_name &&
          nickname === nicknameActual) {
        sinCambios = true;
      }
      if (sinCambios) {
        this.errorEditar = 'No changes were made.';
        return;
      }

      this.guardandoEditar = true;
      this.errorEditar = '';

      try {
        var id_user = estadoAutenticacion.usuario.id_user;
        var nicknameFinal = null;
        if (nickname) {
          nicknameFinal = nickname;
        }

        await actualizarUsuario(id_user, {
          name: name,
          last_name: last_name,
          nickname: nicknameFinal
        });

        estadoAutenticacion.actualizarUsuario({
          name: name,
          last_name: last_name,
          nickname: nicknameFinal
        });

        this.vistaPanel = 'info';
        this.enfocar('pf-edit-btn');
        notificaciones.success("Your information has been updated.", {
          title: "Profile updated"
        });

      } catch (error) {
        console.error('Error al actualizar perfil:', error);

        this.errorEditar = mensajeDeError(error, "Profile wasn't updated. Check the fields and try again.");

      } finally {
        this.guardandoEditar = false;
      }
    },

    // El juego cambia de sala: se actualiza su estado en la lista de
    // favoritos y las salas se recalculan solas
    manejarActualizacionEstado(datos) {
      mudarDeSala(this.$el, datos.gameId, datos.status || 'storage', () => {
        this.favoritos = this.favoritos.map(function (f) {
          if (f.id !== datos.gameId) return f;
          return Object.assign({}, f, { status: datos.status || null });
        });
      });
    },

    soltarHueco,

    irASala(clave) {
      var sala = document.getElementById('pf-room-' + clave);
      if (!sala) return;
      var suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      sala.scrollIntoView({ behavior: suave ? 'smooth' : 'auto', block: 'start' });
      sala.focus({ preventScroll: true });
    },

    async cargarFavoritos() {
      this.favoritosLoading = true;
      try {
        var data = await obtenerListaDeFavoritos();
        if (data && data.favorites) {
          this.favoritos = data.favorites;
        } else {
          this.favoritos = [];
        }
      } catch (error) {
        console.error('Error al cargar favoritos:', error);
        this.favoritos = [];
      } finally {
        this.favoritosLoading = false;
      }
    },

    async quitarFavorito(idGame) {
      var juego = this.favoritos.find(function (f) { return f.id === idGame; });
      var confirmado = await confirmacion.pedir({
        title: 'Take it off the wall?',
        message: (juego ? juego.name : 'This game') + ' will leave your gallery, along with its status. You can add it again from the catalog.',
        confirmLabel: 'Remove'
      });
      if (!confirmado) {
        return;
      }

      this.remover = idGame;
      try {
        await quitarDeFavoritos(idGame);

        var nuevaLista = [];
        for (var i = 0; i < this.favoritos.length; i++) {
          if (this.favoritos[i].id !== idGame) {
            nuevaLista.push(this.favoritos[i]);
          }
        }
        this.favoritos = nuevaLista;

        notificaciones.success("Game removed from your gallery.", { title: "Removed" });

      } catch (error) {
        console.error("Error al quitar favorito:", error);
        notificaciones.error("Game wasn't removed from your gallery. Check your connection and try again.", {
          title: "Gallery not updated"
        });
      } finally {
        this.remover = null;
      }
    },

    irAPanelAdmin() {
      this.router.push('/admin/users');
    },

    irAModeracion() {
      this.router.push('/admin/comments');
    },

    async guardarCambioContraseña() {

      var actual = this.formularioCambiarContraseña.actual;
      var nueva = this.formularioCambiarContraseña.nueva;
      var confirmar = this.formularioCambiarContraseña.confirmar;

      if (!actual || !nueva || !confirmar) {
        this.errorCambiarContraseña = 'All fields are required.';
        return;
      }

      if (nueva.length < 8) {
        this.errorCambiarContraseña = 'New password must be at least 8 characters.';
        return;
      }

      if (nueva !== confirmar) {
        this.errorCambiarContraseña = 'Passwords do not match.';
        return;
      }

      this.cambiandoContraseña = true;
      this.errorCambiarContraseña = '';

      try {
        await cambiarContrasena(actual, nueva);
        this.limpiarFormularios();
        this.enfocar('pf-pwd-btn');
        notificaciones.success("Your password has been updated successfully.", {
          title: "Password changed"
        });

      } catch (error) {
        console.error('Error al cambiar contrasena:', error);

        this.errorCambiarContraseña = mensajeDeError(error, "Password wasn't changed. Check your current password and try again.");

      } finally {
        this.cambiandoContraseña = false;
      }
    }
  }
};
