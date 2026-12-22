<!-- Google exige avisar junto a cada texto traducido por su API y enlazar a
     translate.google.com -->
<template>
  <p class="tg">
    <a href="http://translate.google.com" target="_blank" rel="noopener noreferrer">{{ $t('comun.traducidoPor') }}</a>
  </p>
</template>

<style scoped>
.tg {
  margin: 10px 0 0;
  font-size: 0.8125rem;
  color: var(--gd-ink-3);
}

.tg a {
  display: inline-flex;
  align-items: center;
  color: inherit;
  text-decoration: underline;
  text-underline-offset: 3px;
}

@media (pointer: coarse) {
  .tg a {
    min-height: 44px;
  }
}
</style>
