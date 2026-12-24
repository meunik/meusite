<script setup lang="ts">
/**
 * O fundo do que ocupa a tela toda no celular. Parece o papel de parede embaçado atrás de um vidro, mas é um degradê com
 * as cores dele e a tinta do material por cima: desfoque de verdade, em tela cheia, trava a abertura do aplicativo.
 */
</script>

<template>
  <span class="fundo-de-celular pointer-events-none absolute inset-0 -z-1 block overflow-hidden rounded-[inherit]" aria-hidden="true">
    <span class="absolute inset-0 block bg-janela" />
  </span>
</template>
