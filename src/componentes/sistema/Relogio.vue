<script setup lang="ts">
import { computed } from 'vue'
import { useRelogio } from '@/composables/useRelogio'

const { comData, compacto, emDuasLinhas } = defineProps<{
  /** Data por extenso embaixo da hora (tela de bloqueio). */
  comData?: boolean
  /** Para barras: data curta na mesma linha ou embaixo da hora. */
  compacto?: 'linha' | 'pilha'
  /** As horas em cima dos minutos. */
  emDuasLinhas?: boolean
}>()

const { agora, hora, data, dataCurta, dataNumerica } = useRelogio()
const partes = computed(() => (emDuasLinhas ? hora.value.split(':') : [hora.value]))
const instante = computed(() => agora.value.toISOString())
</script>

<template>
  <time v-if="compacto === 'pilha'" :datetime="instante" :title="data" class="block text-right text-mini/tight tabular-nums">
    {{ hora }}<span class="block">{{ dataNumerica }}</span>
  </time>
  <time v-else-if="compacto" :datetime="instante" :title="data" class="whitespace-nowrap tabular-nums">
    {{ dataCurta }}&ensp;{{ hora }}
  </time>
  <time v-else :datetime="instante" :aria-label="emDuasLinhas ? `${hora}, ${data}` : undefined">
    <template v-for="(parte, indice) in partes" :key="indice"><br v-if="indice">{{ parte }}</template><span v-if="comData" class="block">{{ data }}</span>
  </time>
</template>
