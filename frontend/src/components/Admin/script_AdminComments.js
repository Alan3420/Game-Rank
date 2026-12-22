import {
  obtenerTodosLosComentarios,
  eliminarComentario as eliminarComentarioEnBackend
} from '../../services/comment_services';
import { notificaciones } from '../../store/notificaciones';
import { confirmacion } from '../../store/confirmacion';
import { formatearFechaCorta } from '../../utils/formatoFecha.js';
import { t } from '../../i18n';
import { useRouter, useRoute } from 'vue-router';
import { watchEffect } from 'vue';
import { estadoAutenticacion } from '../../store/autenticacion';
import { salidaDeFila, vecinaDe, enfocarTrasBorrar } from '../../utils/borrarFila.js';


export default {
  name: 'AdminComments',

  data() {
    return {
      comentarios: [],
      filtro: '',
      loading: true,
      // la fila que se esta borrando: solo esa se anima al salir (filtrar no)
      borrandoId: null,
      router: null
    };
  },

  computed: {

    comentariosFiltrados() {

      if (!this.filtro.trim()) {
        return this.comentarios;
      }

      var busqueda = this.filtro.toLowerCase();
      var resultado = [];

      for (var i = 0; i < this.comentarios.length; i++) {

        var c = this.comentarios[i];
        var nombre = '';
        var apellido = '';
        var descripcion = '';

        if (c.username) {
          nombre = c.username.toLowerCase();
        }
        if (c.user_last_name) {
          apellido = c.user_last_name.toLowerCase();
        }
        if (c.description) {
          descripcion = c.description.toLowerCase();
        }

        var apodo = c.nickname ? c.nickname.toLowerCase() : '';
        var juego = String(c.id_game_api || '');

        if (nombre.indexOf(busqueda) !== -1 ||
            apellido.indexOf(busqueda) !== -1 ||
            apodo.indexOf(busqueda) !== -1 ||
            juego.indexOf(busqueda) !== -1 ||
            descripcion.indexOf(busqueda) !== -1) {
          resultado.push(c);
        }
      }

      return resultado;
    }
  },

  mounted() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    this.router = useRouter();
    var route = useRoute();
    var self = this;

    // Misma proteccion que AdminUsers: si no es admin, 404 sin delatar
    var parar = null;
    parar = watchEffect(function () {

      if (estadoAutenticacion.cargando) {
        return;
      }

      var esAdmin = false;
      if (estadoAutenticacion.usuario && estadoAutenticacion.usuario.role === 'admin') {
        esAdmin = true;
      }

      if (!esAdmin) {
        if (parar) {
          parar();
        }
        self.router.replace({
          name: 'not-found',
          params: { pathMatch: route.path.substring(1).split('/') }
        });
        return;
      }

      if (parar) {
        parar();
      }
      self.cargarComentarios();
    });
  },

  methods: {

    salirFila(el, done) {
      if (this.borrandoId !== null && el.dataset.clave === String(this.borrandoId)) {
        this.borrandoId = null;
        salidaDeFila(el, done);
        return;
      }
      done();
    },

    async cargarComentarios() {

      try {
        this.loading = true;
        var data = await obtenerTodosLosComentarios();
        this.comentarios = data.comments;
      } catch (error) {
        console.error('Error al cargar comentarios:', error);
        notificaciones.error(t('admin.aviso.comentariosNoCargan'), { title: t('admin.aviso.errorCarga') });
      } finally {
        this.loading = false;
      }
    },

    async eliminarComentario(comentario) {

      var confirmar = await confirmacion.pedir({
        title: t('admin.aviso.borrarComentario'),
        message: t('admin.aviso.borrarComentarioTexto', { nombre: comentario.username }),
        confirmLabel: t('admin.aviso.borrarComentarioBoton')
      });
      if (!confirmar) {
        return;
      }

      try {
        await eliminarComentarioEnBackend(comentario.id_comment);

        var nuevaLista = [];
        for (var i = 0; i < this.comentarios.length; i++) {
          if (this.comentarios[i].id_comment !== comentario.id_comment) {
            nuevaLista.push(this.comentarios[i]);
          }
        }
        var vecina = vecinaDe(this.comentariosFiltrados, 'id_comment', comentario.id_comment);
        this.borrandoId = comentario.id_comment;
        this.comentarios = nuevaLista;
        this.$nextTick(function () { enfocarTrasBorrar(this.$el, vecina); }.bind(this));

        notificaciones.success(t('admin.aviso.comentarioBorrado'), { title: t('admin.aviso.comentarioBorradoTitulo') });

      } catch (error) {
        console.error('Error al eliminar comentario:', error);
        notificaciones.error(t('admin.aviso.comentarioNoBorrado'), { title: t('admin.aviso.error') });
      }
    },

    formatearFecha(valor) {
      return formatearFechaCorta(valor);
    },

    volver() {
      this.router.push('/profile');
    }
  }
};
