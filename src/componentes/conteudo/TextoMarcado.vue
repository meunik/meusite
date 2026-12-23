<script setup lang="ts">
import { computed } from 'vue'
import NosEmLinha from './NosEmLinha.vue'
import { analisarEmLinha } from '@/utilitarios/markdown/emLinha'

/** Markdown em linha: `**forte**`, `*ênfase*`, código e `[link](https://...)`. HTML aparece como texto. */
const { texto, marca = 'span' } = defineProps<{ texto: string; marca?: string }>()

const nos = computed(() => analisarEmLinha(texto))
</script>

<template>
  <component :is="marca"><NosEmLinha :nos="nos" /></component>
</template>
