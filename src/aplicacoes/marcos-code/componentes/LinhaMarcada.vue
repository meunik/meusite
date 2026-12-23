<script setup lang="ts">
/** Uma linha do terminal com a marca na frente: `>` do visitante, `●` da resposta e da ação, `⎿` do detalhe. */
const { tom = 'destaque', larga } = defineProps<{
  marca: string
  tom?: 'destaque' | 'sucesso' | 'erro' | 'herdado'
  larga?: boolean
}>()
defineSlots<{ default(): unknown }>()

const TONS = { destaque: 'text-texto-destaque', sucesso: 'text-sucesso', erro: 'text-erro', herdado: '' }
</script>

<template>
  <div class="flex">
    <span class="shrink-0" :class="[TONS[tom], larga ? 'w-[3ch]' : 'w-[2ch]']" aria-hidden="true">{{ marca }}</span>
    <div class="min-w-0 flex-1"><slot /></div>
  </div>
</template>
