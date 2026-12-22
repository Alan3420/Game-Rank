<template>
  <div class="au card-world">
    <div class="au-art">
      <ObraAcceso />
    </div>

    <div class="au-main">
      <div class="au-panel">
        <h1 class="au-title">{{ $t('acceso.entrar') }}</h1>
        <p class="au-lead">{{ $t('acceso.entrarLema') }}</p>

        <form v-show="!pasoGoogle" class="au-form" novalidate @submit.prevent="manejarInicioSesion" @keydown.enter="siguienteCampo">
          <div class="au-field">
            <label for="email" class="au-label">{{ $t('acceso.correo') }}</label>
            <input id="email" enterkeyhint="next" v-model="email" type="email" name="email" autocomplete="email" spellcheck="false"
              class="au-input" :aria-invalid="errorVisible.email ? 'true' : 'false'" aria-describedby="email-hint"
              maxlength="100" required>
            <span id="email-hint" class="au-hint au-hint--error">{{ errorVisible.email }}</span>
          </div>

          <div class="au-field">
            <label for="passwd" class="au-label">{{ $t('acceso.clave') }}</label>
            <div class="au-wrap">
              <input id="passwd" enterkeyhint="go" v-model="password" :type="mostrarPassword ? 'text' : 'password'" name="password"
                autocomplete="current-password" class="au-input au-input--eye"
                :aria-invalid="errorVisible.password ? 'true' : 'false'" aria-describedby="passwd-hint"
                maxlength="50" required>
              <button type="button" class="au-eye" :aria-label="mostrarPassword ? $t('acceso.ocultarClave') : $t('acceso.verClave')"
                :aria-pressed="mostrarPassword" @click="mostrarPassword = !mostrarPassword">
                <i aria-hidden="true" class="pi" :class="mostrarPassword ? 'pi-eye-slash' : 'pi-eye'"></i>
              </button>
            </div>
            <span id="passwd-hint" class="au-hint au-hint--error">{{ errorVisible.password }}</span>
          </div>

          <p v-if="errorMessage" class="au-alert" role="alert">{{ errorMessage }}</p>

          <button type="submit" :disabled="loading" class="au-submit">
            <i v-if="loading" aria-hidden="true" class="pi pi-spin pi-spinner"></i>
            {{ loading ? $t('acceso.entrando') : $t('acceso.entrar') }}
          </button>
        </form>

        <AccesoGoogle @paso="pasoGoogle = $event" />

        <p class="au-alt">
          {{ $t('acceso.nuevo') }}
          <router-link :to="{ path: '/register', query: consultaRedirect }" class="au-link">{{ $t('acceso.abrirGaleria') }}</router-link>
        </p>
      </div>
    </div>
  </div>
</template>


<script>
    import jslogin from "./script_login.js";
    import ObraAcceso from "./ObraAcceso.vue";
    import AccesoGoogle from "./AccesoGoogle.vue";

    export default {
        name: 'login',
        components: { ObraAcceso, AccesoGoogle },
        mixins: [jslogin]
    };
</script>

<style scoped src="./style_auth.css"></style>
