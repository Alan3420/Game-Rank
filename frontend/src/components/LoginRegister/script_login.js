import { siguienteCampo } from '../../utils/siguienteCampo.js';
import { t } from '../../i18n/index.js';
import { autenticarUsuario } from "../../services/user_service";
import { estadoAutenticacion } from '../../store/autenticacion';
import { notificaciones } from '../../store/notificaciones';
import { mensajeDeError } from '../../utils/mensajeError.js';
import { abrirCarga, entrarConCarga, rechazarCarga, cerrarCarga } from '../../store/pantallaCarga.js';


export default {
  name: "login",

  data() {
    // recien registrado: la pantalla de cuenta creada trae el email
    var recibido = window.history.state && window.history.state.email;
    return {
      email: typeof recibido === 'string' ? recibido : "",
      password: "",
      mostrarPassword: false,
      intentado: false,
      loading: false,
      errorMessage: ""
    };
  },

  computed: {

    // el destino tras entrar viaja tambien a registro y vuelta
    consultaRedirect() {
      var destino = this.$route.query.redirect;
      return typeof destino === 'string' ? { redirect: destino } : {};
    },

    errorVisible() {
      if (!this.intentado) {
        return { email: '', password: '' };
      }
      return {
        email: this.email.length < 1 ? t('acceso.error.correo') : '',
        password: this.password.length < 8 ? t('acceso.error.claveEntrar') : ''
      };
    },

    formularioValido() {

      var emailValido = false;
      if (this.email.length > 0 && this.email.length <= 100) {
        emailValido = true;
      }

      var passwordValida = false;
      if (this.password.length >= 8 && this.password.length <= 50) {
        passwordValida = true;
      }

      if (emailValido && passwordValida) {
        return true;
      }
      return false;
    }
  },

  methods: {
    siguienteCampo,

    async manejarInicioSesion() {

      if (!this.formularioValido) {
        this.intentado = true;
        var campo = this.email.length < 1 ? 'email' : 'passwd';
        var el = document.getElementById(campo);
        if (el) {
          el.focus();
        }
        return;
      }

      try {
        this.loading = true;
        this.errorMessage = "";
        // la sala se abre al enviar: si entra, sigue cargando; si no, rechaza
        abrirCarga();

        const response = await autenticarUsuario(this.email, this.password);

        estadoAutenticacion.iniciarSesion(response.user, response.token);

        // vuelve a la pagina que pidio antes del login; solo rutas internas
        var destino = this.$route.query.redirect;
        if (typeof destino !== 'string' || destino.charAt(0) !== '/' || destino.charAt(1) === '/') {
          destino = '/';
        }
        // la pantalla de carga adelanta los datos de la vista y luego entra
        await entrarConCarga(this.$router, destino);

      } catch (error) {

        // Si las credenciales son malas esperamos 2s antes de mostrar el
        // error, asi cuesta mas hacer fuerza bruta desde fuera
        if (error.response && error.response.status === 401) {

          await new Promise(function (resolve) {
            setTimeout(resolve, 2000);
          });

          // la sala rechaza la entrada y devuelve el foco a la contraseña; el
          // aviso en linea (role="alert") ya lo anuncia, sin repetirlo en un toast
          await rechazarCarga('passwd');
          this.errorMessage = mensajeDeError(error, t('comun.error.credenciales'));

        } else {
          cerrarCarga('passwd');
          this.errorMessage = t('acceso.error.sinConexion');
          notificaciones.error(t('acceso.error.servidor'), {
            title: t('acceso.error.conexionTitulo')
          });
        }

      } finally {
        this.loading = false;
      }
    }
  }
};
