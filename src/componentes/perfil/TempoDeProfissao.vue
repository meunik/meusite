<script setup lang="ts">
import { INICIO_COMO_DEV, INICIO_DA_PROFISSAO, anosDesde } from '@/dados/carreira'

/** Uma linha: há quanto tempo o Marcos trabalha e, desse tempo, quanto como desenvolvedor. O tamanho do texto é de quem usa. */
const agora = new Date()
const tempos = [
  { anos: anosDesde(INICIO_DA_PROFISSAO, agora), de: 'de profissão' },
  { anos: anosDesde(INICIO_COMO_DEV, agora), de: 'como dev' }
]
</script>

<template>
  <p class="flex flex-wrap gap-x-4 gap-y-1">
    <span v-for="tempo in tempos" :key="tempo.de"><strong class="font-semibold">{{ tempo.anos }} anos</strong> {{ tempo.de }}</span>
  </p>
</template>
