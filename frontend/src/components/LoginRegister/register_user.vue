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
        <h1 class="au-title">Open your gallery</h1>
        <p class="au-lead">Hang the games you play, give each one a room and review what you finish.</p>

        <form class="au-form" novalidate @submit.prevent="manejarRegistro">
          <div class="au-row">
            <div class="au-field">
              <label for="name" class="au-label">First name</label>
              <input id="name" v-model="name" name="name" autocomplete="given-name" type="text" class="au-input"
                :aria-invalid="errorVisible.name ? 'true' : 'false'" aria-describedby="name-hint" maxlength="50" required>
              <span id="name-hint" class="au-hint au-hint--error">{{ errorVisible.name }}</span>
            </div>

            <div class="au-field">
              <label for="last_name" class="au-label">Last name</label>
              <input id="last_name" v-model="last_name" name="last_name" autocomplete="family-name" type="text" class="au-input"
                :aria-invalid="errorVisible.last_name ? 'true' : 'false'" aria-describedby="last-name-hint" maxlength="50" required>
              <span id="last-name-hint" class="au-hint au-hint--error">{{ errorVisible.last_name }}</span>
            </div>
          </div>

          <div class="au-field">
            <label for="nickname" class="au-label">Nickname</label>
            <div class="au-wrap">
              <span class="au-prefix" aria-hidden="true">@</span>
              <input id="nickname" v-model="nickname" name="nickname" autocomplete="username" spellcheck="false"
                type="text" class="au-input au-input--prefix" :aria-invalid="errorVisible.nickname ? 'true' : 'false'"
                aria-describedby="nickname-hint" maxlength="30" required>
            </div>
            <span id="nickname-hint" class="au-hint" :class="{ 'au-hint--error': errorVisible.nickname }">
              3–30 characters: letters, numbers and underscores. Your gallery is public under this name; you can hide it in your account settings.
            </span>
          </div>

          <div class="au-field">
            <label for="email" class="au-label">Email</label>
            <input id="email" v-model="email" name="email" autocomplete="email" spellcheck="false" type="email"
              class="au-input" :aria-invalid="errorVisible.email ? 'true' : 'false'" aria-describedby="email-hint"
              maxlength="100" required>
            <span id="email-hint" class="au-hint" :class="{ 'au-hint--error': errorVisible.email }">
              {{ errorVisible.email || 'Gmail, Outlook, Hotmail, Yahoo, iCloud or Live. Only used to sign you in.' }}
            </span>
          </div>

          <div class="au-row">
            <div class="au-field">
              <label for="password" class="au-label">Password</label>
              <div class="au-wrap">
                <input id="password" v-model="password" name="password" autocomplete="new-password"
                  :type="mostrarPassword ? 'text' : 'password'" class="au-input au-input--eye"
                  :aria-invalid="errorVisible.password ? 'true' : 'false'" aria-describedby="password-hint"
                  maxlength="50" required>
                <button type="button" class="au-eye" :aria-label="mostrarPassword ? 'Hide password' : 'Show password'"
                  :aria-pressed="mostrarPassword" @click="mostrarPassword = !mostrarPassword">
                  <i aria-hidden="true" class="pi" :class="mostrarPassword ? 'pi-eye-slash' : 'pi-eye'"></i>
                </button>
              </div>
              <span id="password-hint" class="au-hint" :class="{ 'au-hint--error': errorVisible.password }">
                {{ errorVisible.password || 'At least 8 characters.' }}
              </span>
            </div>

            <div class="au-field">
              <label for="confirmPassword" class="au-label">Confirm password</label>
              <div class="au-wrap">
                <input id="confirmPassword" v-model="confirmPassword" name="confirm_password" autocomplete="new-password"
                  :type="mostrarConfirmPassword ? 'text' : 'password'" class="au-input au-input--eye"
                  :aria-invalid="errorVisible.confirm ? 'true' : 'false'" aria-describedby="confirm-hint"
                  maxlength="50" required>
                <button type="button" class="au-eye" :aria-label="mostrarConfirmPassword ? 'Hide password' : 'Show password'"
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
                I've read and accept the
                <router-link to="/terminos" target="_blank" class="au-link">Terms and Conditions<span class="sr-only"> (opens in a new tab)</span></router-link>,
                including the
                <router-link to="/privacidad" target="_blank" class="au-link">Privacy Policy<span class="sr-only"> (opens in a new tab)</span></router-link>.
              </span>
            </label>
            <span id="terms-hint" class="au-hint au-hint--error">{{ errorVisible.terminos }}</span>
          </div>

          <p v-if="errorMessage" class="au-alert" role="alert">{{ errorMessage }}</p>

          <button type="submit" :disabled="loading" class="au-submit">
            <i v-if="loading" aria-hidden="true" class="pi pi-spin pi-spinner"></i>
            {{ loading ? 'Opening your gallery…' : 'Open your gallery' }}
          </button>
        </form>

        <p class="au-alt">
          Already have one?
          <router-link :to="{ path: '/login', query: consultaRedirect }" class="au-link">Sign in</router-link>
        </p>
      </div>
    </div>
  </div>
</template>


<script>
    import jsRegister from "./script_register.js";
    import ObraAcceso from "./ObraAcceso.vue";

    export default {
        name: 'register',
        components: { ObraAcceso },
        mixins: [jsRegister],
        computed: {
            anioActual() {
                return new Date().getFullYear();
            }
        }
    };
</script>

<style scoped src="./style_auth.css"></style>
