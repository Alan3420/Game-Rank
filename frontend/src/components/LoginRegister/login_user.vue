<template>
  <div class="au card-world">
    <div class="au-art">
      <ObraAcceso />
    </div>

    <main class="au-main">
      <div class="au-panel">
        <h1 class="au-title">Sign in</h1>
        <p class="au-lead">Your gallery is where you left it.</p>

        <form class="au-form" novalidate @submit.prevent="manejarInicioSesion">
          <div class="au-field">
            <label for="email" class="au-label">Email</label>
            <input id="email" v-model="email" type="email" name="email" autocomplete="email" spellcheck="false"
              class="au-input" :aria-invalid="errorVisible.email ? 'true' : 'false'" aria-describedby="email-hint"
              maxlength="100" required>
            <span id="email-hint" class="au-hint au-hint--error">{{ errorVisible.email }}</span>
          </div>

          <div class="au-field">
            <label for="passwd" class="au-label">Password</label>
            <div class="au-wrap">
              <input id="passwd" v-model="password" :type="mostrarPassword ? 'text' : 'password'" name="password"
                autocomplete="current-password" class="au-input au-input--eye"
                :aria-invalid="errorVisible.password ? 'true' : 'false'" aria-describedby="passwd-hint"
                maxlength="50" required>
              <button type="button" class="au-eye" :aria-label="mostrarPassword ? 'Hide password' : 'Show password'"
                :aria-pressed="mostrarPassword" @click="mostrarPassword = !mostrarPassword">
                <i aria-hidden="true" class="pi" :class="mostrarPassword ? 'pi-eye-slash' : 'pi-eye'"></i>
              </button>
            </div>
            <span id="passwd-hint" class="au-hint au-hint--error">{{ errorVisible.password }}</span>
          </div>

          <p v-if="errorMessage" class="au-alert" role="alert">{{ errorMessage }}</p>

          <button type="submit" :disabled="loading" class="au-submit">
            <i v-if="loading" aria-hidden="true" class="pi pi-spin pi-spinner"></i>
            {{ loading ? 'Signing in…' : 'Sign in' }}
          </button>
        </form>

        <p class="au-alt">
          New here?
          <router-link :to="{ path: '/register', query: consultaRedirect }" class="au-link">Open your gallery</router-link>
        </p>
      </div>
    </main>
  </div>
</template>


<script>
    import jslogin from "./script_login.js";
    import ObraAcceso from "./ObraAcceso.vue";

    export default {
        name: 'login',
        components: { ObraAcceso },
        mixins: [jslogin]
    };
</script>

<style scoped src="./style_auth.css"></style>
