<script setup lang="ts">
import { computed } from 'vue'
import type { FormatoDeOpcao } from '@/tipos/sistema'
import Icone from './Icone.vue'

/** Uma opção de escolha única. Vai sempre dentro de `GrupoDeOpcoes`, que cuida das setas. Sob o mouse o fundo é neutro: a cor é só da escolhida. */
const { formato = 'cartao', selecionado } = defineProps<{
  titulo: string
  descricao?: string
  selecionado: boolean
  formato?: FormatoDeOpcao
}>()
defineEmits<{ escolher: [] }>()
defineSlots<{ previa?(): unknown }>()

const ehCartao = computed(() => formato === 'cartao')
const cores = computed(() => {
  if (!ehCartao.value) return 'hover:bg-campo'
  return selecionado ? 'bg-ativo' : 'bg-cartao hover:bg-campo'
})
/** Fora do cartão, a escolhida ganha uma moldura colorida em volta da imagem. */
const moldura = computed(() => (ehCartao.value ? '' : ['rounded-grande p-0.75', { 'bg-primario': selecionado }]))
const etiqueta = computed(() => (formato === 'etiqueta' && selecionado ? 'rounded-pequeno bg-primario px-2 text-primario-texto' : 'px-2 text-texto-titulo'))
const VISTO = 'grid size-5 shrink-0 place-items-center rounded-pilula bg-primario text-primario-texto'
</script>

<template>
  <button
    type="button"
    role="radio"
    :aria-checked="selecionado"
    :tabindex="selecionado ? 0 : -1"
    class="relative flex min-w-0 flex-col gap-2 rounded-grande p-2 text-left transition-colors duration-(--duracao-rapida)"
    :class="cores"
    @click="$emit('escolher')"
  >
    <span v-if="$slots.previa" class="relative block w-full" :class="moldura">
      <span class="relative block h-24 w-full overflow-hidden rounded-medio bg-campo [clip-path:inset(0_round_var(--radius-medio))]"><slot name="previa" /></span>
      <span v-if="formato === 'visto' && selecionado" class="absolute right-2 bottom-2" :class="VISTO"><Icone nome="lucide:check" :tamanho="14" /></span>
    </span>
    <span v-if="ehCartao" class="flex items-start gap-2 px-1 pb-1">
      <span class="min-w-0 flex-1">
        <span class="block font-semibold text-texto-titulo">{{ titulo }}</span>
        <span v-if="descricao" class="block text-mini text-texto-secundario">{{ descricao }}</span>
      </span>
      <span :class="[VISTO, { invisible: !selecionado }]"><Icone nome="lucide:check" :tamanho="14" /></span>
    </span>
    <span v-else class="flex w-full flex-col items-center text-center text-pequeno">
      <span class="max-w-full truncate" :class="etiqueta">{{ titulo }}</span>
      <span v-if="descricao" class="text-mini text-texto-secundario">{{ descricao }}</span>
    </span>
  </button>
</template>
