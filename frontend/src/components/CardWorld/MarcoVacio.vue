<template>
  <!-- el marco vacio: la marca palida en la pared donde colgaba algo.
       El ancho y el sitio los pone quien lo usa -->
  <div class="mv" aria-hidden="true">
    <span class="mv__lampara"></span>
    <div class="mv__hueco"></div>
  </div>
</template>

<style scoped>
.mv {
  /* --mv-brazo: largo del brazo de la lampara; --mv-hueco: ancho del paspartu;
     --mv-espera: cuando empieza a encenderse */
  position: relative;
  box-sizing: border-box;
  aspect-ratio: 4 / 3;
  border: 1px solid var(--gd-fillet);
  /* la lampara de cuadro ilumina la parte alta del paspartu. Un solo
     degradado de dos colores: con mas, la primera vez congela la pagina */
  background: linear-gradient(rgba(255, 246, 226, 0.24), rgba(0, 0, 0, 0.1)), var(--gd-mat);
  box-shadow:
    inset 0 0 0 5px var(--gd-fillet-gap),
    inset 0 0 0 6px var(--gd-fillet-inner),
    0 32px 64px -20px rgba(0, 0, 0, 0.55),
    0 8px 16px rgba(0, 0, 0, 0.22);
}

/* lampara de laton sobre el marco: brazo y barra */
.mv__lampara {
  position: absolute;
  left: 50%;
  bottom: calc(100% + var(--mv-brazo, clamp(10px, 1vw, 14px)) + 8px);
  width: 42%;
  height: 7px;
  border-radius: 4px;
  background: linear-gradient(rgba(255, 255, 255, 0.34), rgba(0, 0, 0, 0.34)), var(--gd-brass);
  box-shadow: 0 3px 6px rgba(0, 0, 0, 0.35);
  transform: translateX(-50%);
  transform-origin: 50% calc(100% + var(--mv-brazo, clamp(10px, 1vw, 14px)) + 8px);
}

.mv__lampara::before {
  content: '';
  position: absolute;
  left: 50%;
  top: 100%;
  width: 3px;
  height: calc(var(--mv-brazo, clamp(10px, 1vw, 14px)) + 8px);
  background: color-mix(in srgb, var(--gd-brass) 75%, #000);
  transform: translateX(-50%);
}

/* el hueco del paspartu, vacio: se ve la pared del fondo */
.mv__hueco {
  position: absolute;
  inset: var(--mv-hueco, clamp(26px, 3.4vw, 48px));
  background: var(--gd-ground);
  box-shadow: inset 0 3px 10px rgba(0, 0, 0, 0.35);
}

/* al llegar, la lampara duda dos veces, se queda encendida y aun se mece un
   poco sobre su brazo */
.mv::after,
.mv__lampara::after {
  content: '';
  position: absolute;
  inset: 0;
  background: #0B0907;
  opacity: 0;
  pointer-events: none;
}

.mv__lampara::after {
  border-radius: inherit;
}

@media (prefers-reduced-motion: no-preference) {
  .mv::after {
    --mv-sombra: 0.62;
    animation: mv-encender 1500ms linear var(--mv-espera, 420ms) both;
  }

  .mv__lampara::after {
    --mv-sombra: 0.55;
    animation: mv-encender 1500ms linear var(--mv-espera, 420ms) both;
  }

  .mv__lampara {
    animation: mv-mecer 3200ms ease-in-out var(--mv-espera, 420ms) both;
  }
}

@keyframes mv-encender {
  0%, 22% { opacity: var(--mv-sombra); }
  25%, 30% { opacity: 0.12; }
  34%, 62% { opacity: var(--mv-sombra); }
  65%, 71% { opacity: 0.05; }
  75% { opacity: calc(var(--mv-sombra) * 0.7); }
  100% { opacity: 0; }
}

@keyframes mv-mecer {
  0% { rotate: 0deg; }
  12% { rotate: -3.2deg; }
  30% { rotate: 2.3deg; }
  48% { rotate: -1.5deg; }
  66% { rotate: 0.8deg; }
  84% { rotate: -0.3deg; }
  100% { rotate: 0deg; }
}
</style>
