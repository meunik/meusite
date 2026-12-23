<script setup lang="ts">
import type { Bloco } from '@/tipos/cerebro'
import BlocoDeFala from './BlocoDeFala.vue'

defineProps<{ blocos: Bloco[] }>()

const MARCACAO = '[&_strong]:font-bold [&_strong]:text-texto-titulo [&_code]:bg-linha-ativa [&_code]:text-[1em] [&_code]:text-cod-chave'
</script>

<template>
  <div class="flex max-w-[84ch] flex-col gap-2.5" :class="MARCACAO" data-fala>
    <BlocoDeFala v-for="(bloco, indice) in blocos" :key="indice" :bloco="bloco" />
  </div>
</template>
