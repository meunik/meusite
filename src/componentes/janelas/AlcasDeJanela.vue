<script setup lang="ts">
import type { Direcao } from '@/tipos/sistema'

defineEmits<{ iniciar: [direcao: Direcao, evento: PointerEvent] }>()

/** Ficam quase todas para fora, para não cobrir a barra de rolagem da aplicação. Cantos por cima dos lados. */
const ALCAS: [Direcao, string][] = [
  ['n', '-top-1.5 inset-x-3 h-2 cursor-ns-resize'],
  ['s', '-bottom-1.5 inset-x-3 h-2 cursor-ns-resize'],
  ['l', '-right-1.5 inset-y-3 w-2 cursor-ew-resize'],
  ['o', '-left-1.5 inset-y-3 w-2 cursor-ew-resize'],
  ['ne', '-top-1.5 -right-1.5 size-4 cursor-nesw-resize'],
  ['no', '-top-1.5 -left-1.5 size-4 cursor-nwse-resize'],
  ['se', '-right-1.5 -bottom-1.5 size-4 cursor-nwse-resize'],
  ['so', '-bottom-1.5 -left-1.5 size-4 cursor-nesw-resize']
]
</script>

<template>
  <div
    v-for="[direcao, classes] in ALCAS"
    :key="direcao"
    :data-alca="direcao"
    class="absolute touch-none"
    :class="classes"
    @pointerdown="$emit('iniciar', direcao, $event)"
  />
</template>
