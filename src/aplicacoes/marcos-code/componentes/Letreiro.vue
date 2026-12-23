<script setup lang="ts">
import { ALTURA_DO_LETREIRO, desenharPalavra } from './letreiro'

const ESPACO = 2
const marcos = desenharPalavra('MARCOS')
const code = desenharPalavra('CODE', marcos.fim + ESPACO)
</script>

<template>
  <svg
    class="block h-auto w-full max-w-102"
    :viewBox="`0 0 ${code.fim + 3} ${ALTURA_DO_LETREIRO}`"
    shape-rendering="crispEdges"
    aria-hidden="true"
  >
    <path class="fill-destaque" :d="marcos.traco" />
    <path class="fill-texto-titulo" :d="code.traco" />
    <path class="pisca fill-destaque" :d="`M${code.fim} 0h2v${ALTURA_DO_LETREIRO}h-2z`" />
  </svg>
</template>

<style scoped src="./piscar.css"></style>
