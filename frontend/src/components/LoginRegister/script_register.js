import { siguienteCampo } from '../../utils/siguienteCampo.js';
import { t } from '../../i18n/index.js';
import { registrarUsuario } from "../../services/user_service";
import { notificaciones } from '../../store/notificaciones';
import { mensajeDeError } from '../../utils/mensajeError.js';
import { mostrarRegistroCompletado } from '../../store/registroCompletado.js';


export default {
  name: "register",

  data() {
    return {
      name: "",
      last_name: "",
      nickname: "",
      email: "",
      password: "",
      confirmPassword: "",
      mostrarPassword: false,
      mostrarConfirmPassword: false,
      aceptaTerminos: false,
      // Tras el primer envio fallido se muestran todos los errores
      intentado: false,
      loading: false,
      errorMessage: "",
      pasoGoogle: false
    };
  },

  computed: {

    consultaRedirect() {
      var destino = this.$route.query.redirect;
      return typeof destino === 'string' ? { redirect: destino } : {};
    },

    nicknameValido() {
      var patron = /^[a-zA-Z0-9_]{3,30}$/;
      if (patron.test(this.nickname)) {
        return true;
      }
      return false;
    },

    // Filtramos dominios para que no se registre cualquier email tonto
    // de un solo uso, pegamos los mas comunes y ya
    emailDominioValido() {

      var dominiosPermitidos = [
        'gmail.com',
        'hotmail.com',
        'hotmail.es',
        'outlook.com',
        'outlook.es',
        'yahoo.com',
        'yahoo.es',
        'icloud.com',
        'live.com'
      ];

      var partes = this.email.split('@');

      if (partes.length !== 2) {
        return false;
      }

      var dominio = partes[1].toLowerCase();

      if (dominiosPermitidos.indexOf(dominio) !== -1) {
        return true;
      }
      return false;
    },

    // Mensaje por campo; vacio si el campo esta bien
    erroresCampos() {
      var e = {};
      e.name = this.name.trim().length < 1 ? t('acceso.error.nombre') : '';
      e.last_name = this.last_name.trim().length < 1 ? t('acceso.error.apellido') : '';
      e.nickname = this.nicknameValido ? '' : t('acceso.apodoError');
      if (this.email.length < 1) {
        e.email = t('acceso.error.correo');
      } else if (!this.emailDominioValido) {
        e.email = t('acceso.error.dominio');
      } else {
        e.email = '';
      }
      e.password = this.password.length < 8 ? t('acceso.error.clave') : '';
      e.confirm = this.password !== this.confirmPassword ? t('acceso.error.noCoinciden') : '';
      e.terminos = this.aceptaTerminos ? '' : t('acceso.error.terminos');
      return e;
    },

    // Se muestra el error de un campo si ya se intento enviar o si el
    // campo tiene texto y es invalido
    errorVisible() {
      var e = this.erroresCampos;
      return {
        name: this.intentado ? e.name : '',
        last_name: this.intentado ? e.last_name : '',
        nickname: (this.intentado || this.nickname) ? e.nickname : '',
        email: (this.intentado || this.email) ? e.email : '',
        password: this.intentado ? e.password : '',
        confirm: (this.intentado || this.confirmPassword) ? e.confirm : '',
        terminos: this.intentado ? e.terminos : ''
      };
    },

    formularioValido() {

      if (this.name.length < 1 || this.name.length > 50) {
        return false;
      }

      if (this.last_name.length < 1 || this.last_name.length > 50) {
        return false;
      }

      if (!this.nicknameValido) {
        return false;
      }

      if (this.email.length < 1 || this.email.length > 100) {
        return false;
      }

      if (!this.emailDominioValido) {
        return false;
      }

      if (this.password.length < 8 || this.password.length > 50) {
        return false;
      }

      if (this.password !== this.confirmPassword) {
        return false;
      }

      if (!this.aceptaTerminos) {
        return false;
      }

      return true;
    }
  },

  methods: {
    siguienteCampo,

    async manejarRegistro() {

      if (!this.formularioValido) {
        this.intentado = true;
        // Foco en el primer campo con error
        var orden = [['name', 'name'], ['last_name', 'last_name'], ['nickname', 'nickname'], ['email', 'email'],
          ['password', 'password'], ['confirm', 'confirmPassword'], ['terminos', 'terms']];
        for (var i = 0; i < orden.length; i++) {
          if (this.erroresCampos[orden[i][0]]) {
            var el = document.getElementById(orden[i][1]);
            if (el) {
              el.focus();
            }
            break;
          }
        }
        return;
      }

      try {
        this.loading = true;
        this.errorMessage = "";

        await registrarUsuario(
          this.name,
          this.last_name,
          this.nickname,
          this.email,
          this.password
        );

        // pantalla de cuenta creada (en App): ella lleva al login con el
        // email ya escrito
        mostrarRegistroCompletado(this.email.trim(), this.consultaRedirect);

      } catch (error) {

        if (error.response && error.response.status === 409) {

          // Espera de 2s para que cueste mas probar nicknames/emails
          // a base de spamear el endpoint
          await new Promise(function (resolve) {
            setTimeout(resolve, 2000);
          });

          this.errorMessage = mensajeDeError(error, t('acceso.error.enUso'));
          notificaciones.error(this.errorMessage, {
            title: t('acceso.error.registroTitulo')
          });

        } else {
          this.errorMessage = t('acceso.error.noAbierta');
          notificaciones.error(t('acceso.error.noCreada'), {
            title: t('acceso.error.registroErrorTitulo')
          });
        }

      } finally {
        this.loading = false;
      }
    }
  }
};
