<template>
  <!-- Simbolo de Game Rank: tres marcos que se alejan por la pared bajo un
       raíl de galeria. Los marcos usan currentColor (tinta del tema) y la
       obra del primer marco, el laton. Decorativo: el nombre va en texto. -->
  <svg class="brand-mark" viewBox="0 -18.48 234.32 194.48" aria-hidden="true" focusable="false">
    <path fill="currentColor" fill-rule="evenodd" d="M0 0 L92 26.99 L92 149.01 L0 176Z M12 160.96 L83.68 142.8 L83.68 33.2 L12 15.04Z M112 32.85 L167.2 49.05 L167.2 126.95 L112 143.15Z M119.52 133.72 L161.89 122.99 L161.89 53.01 L119.52 42.28Z M179.2 52.57 L212.32 62.28 L212.32 113.72 L179.2 123.43Z M184.03 117.38 L208.81 111.1 L208.81 64.9 L184.03 58.62Z M0 -18.48 L234.32 65.75 L0 -8.8Z" />
    <path class="brand-mark__obra" d="M29.2 39.81 L66.48 46.45 L66.48 129.55 L29.2 136.19Z" />
  </svg>
</template>

<style scoped>
.brand-mark {
  display: block;
  flex-shrink: 0;
  height: 1em;
  width: auto;
  overflow: visible;
}

.brand-mark__obra {
  fill: var(--gd-brass);
}
</style>
