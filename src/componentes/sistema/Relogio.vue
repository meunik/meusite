<script setup lang="ts">
import { computed } from 'vue'
import { useRelogio } from '@/composables/useRelogio'

const { comData, compacto } = defineProps<{
  /** Data por extenso embaixo da hora (tela de bloqueio). */
  comData?: boolean
  /** Para barras: data curta na mesma linha ou embaixo da hora. */
  compacto?: 'linha' | 'pilha'
}>()

const { agora, hora, data, dataCurta, dataNumerica } = useRelogio()
const instante = computed(() => agora.value.toISOString())
</script>

<template>
  <time v-if="compacto === 'pilha'" :datetime="instante" :title="data" class="block text-right text-mini/tight tabular-nums">
    {{ hora }}<span class="block">{{ dataNumerica }}</span>
  </time>
  <time v-else-if="compacto" :datetime="instante" :title="data" class="whitespace-nowrap tabular-nums">
    {{ dataCurta }}&ensp;{{ hora }}
  </time>
  <time v-else :datetime="instante">
    {{ hora }}<span v-if="comData" class="block">{{ data }}</span>
  </time>
</template>
