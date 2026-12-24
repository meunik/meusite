<script setup lang="ts">
import { INICIO_COMO_DEV, INICIO_DA_PROFISSAO, anosDesde } from '@/dados/carreira'

/** Uma linha discreta: há quanto tempo o Marcos trabalha e, desse tempo, quanto como desenvolvedor. */
const agora = new Date()
const tempos = [
  { anos: anosDesde(INICIO_DA_PROFISSAO, agora), de: 'de profissão' },
  { anos: anosDesde(INICIO_COMO_DEV, agora), de: 'como dev' }
]
</script>

<template>
  <p class="flex justify-center gap-x-4 text-mini opacity-75">
    <span v-for="tempo in tempos" :key="tempo.de">{{ tempo.anos }} anos {{ tempo.de }}</span>
  </p>
</template>
