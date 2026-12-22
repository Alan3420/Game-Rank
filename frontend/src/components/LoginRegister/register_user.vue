<template>
  <div class="au au--register card-world">
    <div class="au-art">
      <!-- la cartela de la recepcion se rellena con el apodo segun se escribe -->
      <ObraAcceso>
        <template #default="{ obra }">
          <span class="ao__name">@{{ nickname || 'your_nickname' }}</span>
          <span>Gallery opened {{ anioActual }}</span>
          <span v-if="obra" class="au-credit">On the wall: {{ obra.name }}</span>
        </template>
      </ObraAcceso>
    </div>

    <div class="au-main">
      <div class="au-panel">
        <h1 class="au-title">{{ $t('acceso.abrirGaleria') }}</h1>
        <p class="au-lead">{{ $t('acceso.registroLema') }}</p>

        <form v-show="!pasoGoogle" class="au-form" novalidate @submit.prevent="manejarRegistro" @keydown.enter="siguienteCampo">
          <div class="au-row">
            <div class="au-field">
              <label for="name" class="au-label">{{ $t('acceso.nombre') }}</label>
              <input id="name" enterkeyhint="next" v-model="name" name="name" autocomplete="given-name" type="text" class="au-input"
                :aria-invalid="errorVisible.name ? 'true' : 'false'" aria-describedby="name-hint" maxlength="50" required>
              <span id="name-hint" class="au-hint au-hint--error">{{ errorVisible.name }}</span>
            </div>

            <div class="au-field">
              <label for="last_name" class="au-label">{{ $t('acceso.apellido') }}</label>
              <input id="last_name" enterkeyhint="next" v-model="last_name" name="last_name" autocomplete="family-name" type="text" class="au-input"
                :aria-invalid="errorVisible.last_name ? 'true' : 'false'" aria-describedby="last-name-hint" maxlength="50" required>
              <span id="last-name-hint" class="au-hint au-hint--error">{{ errorVisible.last_name }}</span>
            </div>
          </div>

          <div class="au-field">
            <label for="nickname" class="au-label">{{ $t('acceso.apodo') }}</label>
            <div class="au-wrap">
              <span class="au-prefix" aria-hidden="true">@</span>
              <input id="nickname" enterkeyhint="next" autocapitalize="none" autocorrect="off" v-model="nickname" name="nickname" autocomplete="username" spellcheck="false"
                type="text" class="au-input au-input--prefix" :aria-invalid="errorVisible.nickname ? 'true' : 'false'"
                aria-describedby="nickname-hint" maxlength="30" required>
            </div>
            <span id="nickname-hint" class="au-hint" :class="{ 'au-hint--error': errorVisible.nickname }">
              {{ $t('acceso.apodoAyuda') }}
            </span>
          </div>

          <div class="au-field">
            <label for="email" class="au-label">{{ $t('acceso.correo') }}</label>
            <input id="email" enterkeyhint="next" v-model="email" name="email" autocomplete="email" spellcheck="false" type="email"
              class="au-input" :aria-invalid="errorVisible.email ? 'true' : 'false'" aria-describedby="email-hint"
              maxlength="100" required>
            <span id="email-hint" class="au-hint" :class="{ 'au-hint--error': errorVisible.email }">
              {{ errorVisible.email || $t('acceso.correoAyuda') }}
            </span>
          </div>

          <div class="au-row">
            <div class="au-field">
              <label for="password" class="au-label">{{ $t('acceso.clave') }}</label>
              <div class="au-wrap">
                <input id="password" enterkeyhint="next" v-model="password" name="password" autocomplete="new-password"
                  :type="mostrarPassword ? 'text' : 'password'" class="au-input au-input--eye"
                  :aria-invalid="errorVisible.password ? 'true' : 'false'" aria-describedby="password-hint"
                  maxlength="50" required>
                <button type="button" class="au-eye" :aria-label="mostrarPassword ? $t('acceso.ocultarClave') : $t('acceso.verClave')"
                  :aria-pressed="mostrarPassword" @click="mostrarPassword = !mostrarPassword">
                  <i aria-hidden="true" class="pi" :class="mostrarPassword ? 'pi-eye-slash' : 'pi-eye'"></i>
                </button>
              </div>
              <span id="password-hint" class="au-hint" :class="{ 'au-hint--error': errorVisible.password }">
                {{ errorVisible.password || $t('acceso.claveAyuda') }}
              </span>
            </div>

            <div class="au-field">
              <label for="confirmPassword" class="au-label">{{ $t('acceso.confirmarClave') }}</label>
              <div class="au-wrap">
                <input id="confirmPassword" enterkeyhint="go" v-model="confirmPassword" name="confirm_password" autocomplete="new-password"
                  :type="mostrarConfirmPassword ? 'text' : 'password'" class="au-input au-input--eye"
                  :aria-invalid="errorVisible.confirm ? 'true' : 'false'" aria-describedby="confirm-hint"
                  maxlength="50" required>
                <button type="button" class="au-eye" :aria-label="mostrarConfirmPassword ? $t('acceso.ocultarClave') : $t('acceso.verClave')"
                  :aria-pressed="mostrarConfirmPassword" @click="mostrarConfirmPassword = !mostrarConfirmPassword">
                  <i aria-hidden="true" class="pi" :class="mostrarConfirmPassword ? 'pi-eye-slash' : 'pi-eye'"></i>
                </button>
              </div>
              <span id="confirm-hint" class="au-hint au-hint--error">{{ errorVisible.confirm }}</span>
            </div>
          </div>

          <div class="au-field">
            <label class="au-check">
              <input id="terms" v-model="aceptaTerminos" type="checkbox" class="au-check__box"
                :aria-invalid="errorVisible.terminos ? 'true' : 'false'" aria-describedby="terms-hint">
              <span>
                {{ $t('acceso.acepto') }}
                <router-link to="/terminos" target="_blank" class="au-link">{{ $t('acceso.terminos') }}<span class="sr-only">{{ $t('acceso.nuevaPestana') }}</span></router-link>{{ $t('acceso.incluida') }}
                <router-link to="/privacidad" target="_blank" class="au-link">{{ $t('acceso.privacidad') }}<span class="sr-only">{{ $t('acceso.nuevaPestana') }}</span></router-link>.
              </span>
            </label>
            <span id="terms-hint" class="au-hint au-hint--error">{{ errorVisible.terminos }}</span>
          </div>

          <p v-if="errorMessage" class="au-alert" role="alert">{{ errorMessage }}</p>

          <button type="submit" :disabled="loading" class="au-submit">
            <i v-if="loading" aria-hidden="true" class="pi pi-spin pi-spinner"></i>
            {{ loading ? $t('acceso.abriendo') : $t('acceso.abrirGaleria') }}
          </button>
        </form>

        <AccesoGoogle @paso="pasoGoogle = $event" />

        <p class="au-alt">
          {{ $t('acceso.yaTienes') }}
          <router-link :to="{ path: '/login', query: consultaRedirect }" class="au-link">{{ $t('acceso.entrar') }}</router-link>
        </p>
      </div>
    </div>
  </div>
</template>


<script>
    import jsRegister from "./script_register.js";
    import ObraAcceso from "./ObraAcceso.vue";
    import AccesoGoogle from "./AccesoGoogle.vue";

    export default {
        name: 'register',
        components: { ObraAcceso, AccesoGoogle },
        mixins: [jsRegister],
        computed: {
            anioActual() {
                return new Date().getFullYear();
            }
        }
    };
</script>

<style scoped src="./style_auth.css"></style>
