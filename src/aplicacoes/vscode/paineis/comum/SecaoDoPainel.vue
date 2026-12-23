<script setup lang="ts">
import Secao from '@/componentes/base/Secao.vue'

/** A `Secao` recolhível dos painéis do VSCode, com a contagem ao lado do título. */
defineProps<{
  titulo: string
  contagem?: number
  /** O conteúdo rola dentro da altura que sobrar. */
  preenche?: boolean
}>()
defineSlots<{ default?(): unknown; acoes?(): unknown }>()
</script>

<template>
  <Secao
    :titulo="titulo"
    :nivel="3"
    variante="painel"
    recolhivel
    :preenche="preenche"
  >
    <template #acoes>
      <span v-if="contagem !== undefined" class="shrink-0 rounded-pilula bg-ativo px-2 text-mini text-texto-titulo">{{ contagem }}</span>
      <slot name="acoes" />
    </template>
    <slot />
  </Secao>
</template>
