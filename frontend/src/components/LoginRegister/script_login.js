import { autenticarUsuario } from "../../services/user_service";
import { estadoAutenticacion } from '../../store/autenticacion';
import { notificaciones } from '../../store/notificaciones';
import { mensajeDeError } from '../../utils/mensajeError.js';


export default {
  name: "login",

  data() {
    return {
      email: "",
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
        email: this.email.length < 1 ? 'Enter your email.' : '',
        password: this.password.length < 8 ? 'Your password has at least 8 characters.' : ''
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

        const response = await autenticarUsuario(this.email, this.password);

        estadoAutenticacion.iniciarSesion(response.user, response.token);

        notificaciones.success(
          'Welcome ' + response.user.name + ", you've signed in successfully.",
          { title: "Welcome back!" }
        );

        // vuelve a la pagina que pidio antes del login; solo rutas internas
        var destino = this.$route.query.redirect;
        if (typeof destino !== 'string' || destino.charAt(0) !== '/' || destino.charAt(1) === '/') {
          destino = '/';
        }
        this.$router.push(destino);

      } catch (error) {

        // Si las credenciales son malas esperamos 2s antes de mostrar el
        // error, asi cuesta mas hacer fuerza bruta desde fuera
        if (error.response && error.response.status === 401) {

          await new Promise(function (resolve) {
            setTimeout(resolve, 2000);
          });

          this.errorMessage = mensajeDeError(error, 'Incorrect email or password.');
          notificaciones.error(this.errorMessage, {
            title: "Incorrect credentials"
          });

        } else {
          this.errorMessage = "We couldn't reach Game Rank. Check your connection and try again.";
          notificaciones.error("Server unreachable. Check your connection and try again in a few minutes.", {
            title: "Connection error"
          });
        }

      } finally {
        this.loading = false;
      }
    }
  }
};
