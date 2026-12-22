import {
  obtenerListaDeUsuarios,
  cambiarRolDeUsuario,
  eliminarUsuario as eliminarUsuarioEnBackend
} from '../../services/user_service';
import { notificaciones } from '../../store/notificaciones';
import { confirmacion } from '../../store/confirmacion';
import { formatearFechaCorta } from '../../utils/formatoFecha.js';
import { t } from '../../i18n';
import { useRouter, useRoute } from 'vue-router';
import { watchEffect } from 'vue';
import { estadoAutenticacion } from '../../store/autenticacion';
import { salidaDeFila, vecinaDe, enfocarTrasBorrar } from '../../utils/borrarFila.js';


export default {
  name: 'AdminUsers',

  data() {
    return {
      usuarios: [],
      filtro: '',
      loading: true,
      // la fila que se esta borrando: solo esa se anima al salir (filtrar no)
      borrandoId: null,
      router: null
    };
  },

  computed: {

    usuariosFiltrados() {

      if (!this.filtro.trim()) {
        return this.usuarios;
      }

      var busqueda = this.filtro.toLowerCase();
      var resultado = [];

      for (var i = 0; i < this.usuarios.length; i++) {

        var u = this.usuarios[i];
        var nombre = '';
        var apellido = '';
        var email = '';

        if (u.name) {
          nombre = u.name.toLowerCase();
        }
        if (u.last_name) {
          apellido = u.last_name.toLowerCase();
        }
        if (u.email) {
          email = u.email.toLowerCase();
        }
        var apodo = u.nickname ? u.nickname.toLowerCase() : '';

        if (nombre.indexOf(busqueda) !== -1 ||
            apellido.indexOf(busqueda) !== -1 ||
            apodo.indexOf(busqueda) !== -1 ||
            email.indexOf(busqueda) !== -1) {
          resultado.push(u);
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

    // Esperamos a que la sesion termine de cargar para validar el rol.
    // Si no es admin sacamos un 404 (sin delatar que la ruta existe) y
    // si lo es cargamos los usuarios. En cualquier caso cortamos el watcher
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
      self.cargarUsuarios();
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

    async cargarUsuarios() {

      try {
        this.loading = true;
        var data = await obtenerListaDeUsuarios();
        this.usuarios = data.users;
      } catch (error) {
        console.error('Error al cargar usuarios:', error);
        notificaciones.error(t('admin.aviso.usuariosNoCargan'), {
          title: t('admin.aviso.errorCarga')
        });
      } finally {
        this.loading = false;
      }
    },

    async promoverAdmin(usuario) {

      try {
        await cambiarRolDeUsuario(usuario.id_user, 'admin');
        usuario.role = 'admin';
        notificaciones.success(t('admin.aviso.ascendido', { nombre: usuario.name }), {
          title: t('admin.aviso.ascendidoTitulo')
        });
      } catch (error) {
        console.error('Error al promover usuario:', error);
        notificaciones.error(t('admin.aviso.noAscendido'), {
          title: t('admin.aviso.error')
        });
      }
    },

    async degradarAdmin(usuario) {

      try {
        await cambiarRolDeUsuario(usuario.id_user, 'user');
        usuario.role = 'user';
        notificaciones.success(t('admin.aviso.degradado', { nombre: usuario.name }), {
          title: t('admin.aviso.degradadoTitulo')
        });
      } catch (error) {
        console.error('Error al degradar usuario:', error);
        notificaciones.error(t('admin.aviso.noDegradado'), {
          title: t('admin.aviso.error')
        });
      }
    },

    async eliminarUsuario(usuario) {

      var confirmar = await confirmacion.pedir({
        title: t('admin.aviso.borrarUsuario'),
        message: t('admin.aviso.borrarUsuarioTexto', { nombre: (usuario.name + ' ' + (usuario.last_name || '')).trim() }),
        confirmLabel: t('admin.aviso.borrarUsuarioBoton')
      });
      if (!confirmar) {
        return;
      }

      try {
        await eliminarUsuarioEnBackend(usuario.id_user);

        var nuevaLista = [];
        for (var i = 0; i < this.usuarios.length; i++) {
          if (this.usuarios[i].id_user !== usuario.id_user) {
            nuevaLista.push(this.usuarios[i]);
          }
        }
        var vecina = vecinaDe(this.usuariosFiltrados, 'id_user', usuario.id_user);
        this.borrandoId = usuario.id_user;
        this.usuarios = nuevaLista;
        this.$nextTick(function () { enfocarTrasBorrar(this.$el, vecina); }.bind(this));

        notificaciones.success(t('admin.aviso.usuarioBorrado', { nombre: usuario.name }), {
          title: t('admin.aviso.usuarioBorradoTitulo')
        });

      } catch (error) {
        console.error('Error al eliminar usuario:', error);
        notificaciones.error(t('admin.aviso.usuarioNoBorrado'), {
          title: t('admin.aviso.error')
        });
      }
    },

    volver() {
      this.router.push('/profile');
    },

    formatearFecha(fecha) {

      if (!fecha) {
        return t('admin.noDisponible');
      }

      return formatearFechaCorta(fecha);
    }
  }
};
