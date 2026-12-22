<template>
  <div v-if="disponible" class="au-google">
    <div v-show="!paso">
      <p class="au-sep"><span>{{ $t('acceso.google.o') }}</span></p>
      <div ref="boton" class="au-google__boton" data-sin-descifrado :aria-busy="enviando ? 'true' : 'false'"></div>
      <p class="au-google__estado" role="status">{{ enviando ? $t('acceso.google.comprobando') : '' }}</p>
      <p v-if="claveError && !paso" class="au-alert" role="alert">{{ $t(claveError) }}</p>
    </div>

    <form v-if="paso" class="au-form" novalidate aria-labelledby="google-titulo" @submit.prevent="continuar">
      <div>
        <h2 id="google-titulo" class="au-google__titulo">
          {{ $t(paso === 'password' ? 'acceso.google.vincularTitulo' : 'acceso.google.apodoTitulo') }}
        </h2>
        <p class="au-google__texto">
          {{ $t(paso === 'password' ? 'acceso.google.vincularLema' : 'acceso.google.apodoLema', { correo: correo }) }}
        </p>
      </div>

      <div v-if="paso === 'password'" class="au-field">
        <label for="google-clave" class="au-label">{{ $t('acceso.clave') }}</label>
        <input id="google-clave" ref="campo" v-model="clave" type="password" autocomplete="current-password"
          enterkeyhint="go" class="au-input" maxlength="50" :aria-invalid="claveError ? 'true' : 'false'">
      </div>

      <template v-else>
        <div class="au-field">
          <label for="google-apodo" class="au-label">{{ $t('acceso.apodo') }}</label>
          <div class="au-wrap">
            <span class="au-prefix" aria-hidden="true">@</span>
            <input id="google-apodo" ref="campo" v-model="apodo" type="text" autocapitalize="none" autocorrect="off"
              spellcheck="false" autocomplete="username" enterkeyhint="go" class="au-input au-input--prefix"
              maxlength="30" aria-describedby="google-apodo-ayuda">
          </div>
          <span id="google-apodo-ayuda" class="au-hint">{{ $t('acceso.apodoAyuda') }}</span>
        </div>

        <label class="au-check">
          <input id="google-terminos" v-model="aceptaTerminos" type="checkbox" class="au-check__box">
          <span>
            {{ $t('acceso.acepto') }}
            <router-link to="/terminos" target="_blank" class="au-link">{{ $t('acceso.terminos') }}<span class="sr-only">{{ $t('acceso.nuevaPestana') }}</span></router-link>{{ $t('acceso.incluida') }}
            <router-link to="/privacidad" target="_blank" class="au-link">{{ $t('acceso.privacidad') }}<span class="sr-only">{{ $t('acceso.nuevaPestana') }}</span></router-link>.
          </span>
        </label>
      </template>

      <p v-if="claveError" class="au-alert" role="alert">{{ $t(claveError) }}</p>

      <button type="submit" :disabled="enviando" class="au-submit">
        <i v-if="enviando" aria-hidden="true" class="pi pi-spin pi-spinner"></i>
        {{ $t(paso === 'password' ? 'acceso.google.vincular' : 'acceso.google.crear') }}
      </button>
      <button type="button" class="au-google__cancelar au-link" @click="cancelar">
        {{ $t('acceso.google.cancelar') }}
      </button>
    </form>
  </div>
</template>

<script>
import { ID_CLIENTE_GOOGLE, alRecibirCredencial, cargarGoogle } from '../../services/google_identity.js';
import { entrarConGoogle } from '../../services/user_service.js';
import { estadoAutenticacion } from '../../store/autenticacion';
import { entrarConCarga } from '../../store/pantallaCarga.js';
import { destinoInterno } from '../../utils/destinoInterno.js';

export default {
  name: 'AccesoGoogle',

  // el formulario de la vista se oculta mientras falta un dato
  emits: ['paso'],

  data() {
    return {
      disponible: !!ID_CLIENTE_GOOGLE,
      credencial: '',
      paso: '',
      correo: '',
      clave: '',
      apodo: '',
      aceptaTerminos: false,
      enviando: false,
      // clave del diccionario: asi el aviso cambia con el idioma
      claveError: ''
    };
  },

  watch: {
    paso(valor) {
      this.$emit('paso', !!valor);
    },
    '$idioma.actual': 'pintar'
  },

  mounted() {
    if (!this.disponible) return;

    this.baja = alRecibirCredencial((credencial) => {
      this.credencial = credencial;
      this.enviar({});
    });

    this.ancho = 0;
    this.observarTema = new MutationObserver(() => this.pintar());
    this.observarTema.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    this.observarAncho = new ResizeObserver(() => {
      if (this.anchoDisponible() !== this.ancho) this.pintar();
    });
    this.observarAncho.observe(this.$refs.boton);

    cargarGoogle()
      .then(() => this.pintar())
      .catch(() => { this.claveError = 'acceso.google.sinScript'; });
  },

  beforeUnmount() {
    if (this.baja) this.baja();
    if (this.observarTema) this.observarTema.disconnect();
    if (this.observarAncho) this.observarAncho.disconnect();
  },

  methods: {
    // Google admite botones de 200 a 400 px
    anchoDisponible() {
      var caja = this.$refs.boton;
      if (!caja || !caja.clientWidth) return this.ancho;
      return Math.min(400, Math.max(200, caja.clientWidth));
    },

    pintar() {
      var caja = this.$refs.boton;
      if (!caja || !window.google || !window.google.accounts) return;
      this.ancho = this.anchoDisponible() || 320;
      caja.textContent = '';
      window.google.accounts.id.renderButton(caja, {
        type: 'standard',
        theme: document.documentElement.getAttribute('data-theme') === 'dark' ? 'filled_black' : 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'rectangular',
        logo_alignment: 'center',
        width: this.ancho,
        locale: this.$idioma.actual
      });
    },

    abrirPaso(respuesta) {
      this.paso = respuesta.step;
      this.correo = respuesta.email;
      this.apodo = respuesta.suggested || '';
      this.$nextTick(() => {
        if (this.$refs.campo) this.$refs.campo.focus();
      });
    },

    cancelar() {
      this.paso = '';
      this.credencial = '';
      this.clave = '';
      this.aceptaTerminos = false;
      this.claveError = '';
    },

    continuar() {
      if (this.enviando) return;

      if (this.paso === 'password') {
        if (!this.clave) {
          this.claveError = 'acceso.google.faltaClave';
          return;
        }
        this.enviar({ password: this.clave });
        return;
      }

      if (!/^[a-zA-Z0-9_]{3,30}$/.test(this.apodo)) {
        this.claveError = 'acceso.apodoError';
        return;
      }
      if (!this.aceptaTerminos) {
        this.claveError = 'acceso.error.terminos';
        return;
      }
      this.enviar({ nickname: this.apodo });
    },

    async enviar(datos) {
      this.enviando = true;
      this.claveError = '';
      try {
        const respuesta = await entrarConGoogle(this.credencial, datos);
        if (respuesta.step) {
          this.abrirPaso(respuesta);
          return;
        }
        estadoAutenticacion.iniciarSesion(respuesta.user, respuesta.token);
        await entrarConCarga(this.$router, destinoInterno(this.$route.query.redirect));
      } catch (error) {
        this.mostrarFallo(error);
      } finally {
        this.enviando = false;
      }
    },

    mostrarFallo(error) {
      var estado = error.response ? error.response.status : 0;

      if (estado === 403) {
        this.clave = '';
        this.claveError = 'acceso.google.claveMal';
      } else if (estado === 409) {
        if (this.paso === 'nickname') {
          this.claveError = 'comun.error.apodoUsado';
        } else {
          this.claveError = 'acceso.google.otraCuenta';
        }
      } else if (estado === 400) {
        // la credencial de Google caduca a la hora: hay que pedir otra
        this.cancelar();
        this.claveError = 'acceso.google.caducada';
      } else if (estado === 429) {
        this.claveError = 'comun.error.demasiadas';
      } else if (estado) {
        this.claveError = 'acceso.google.noDisponible';
      } else {
        this.claveError = 'acceso.error.sinConexion';
      }
    }
  }
};
</script>

<style scoped src="./style_auth.css"></style>
