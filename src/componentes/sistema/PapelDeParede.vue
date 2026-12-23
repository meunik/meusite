<script setup lang="ts">
import type { IdPapel } from '@/tipos/sistema'

/** O mesmo componente no fundo, na tela de bloqueio e na miniatura. Os desenhos ficam em `estilos/papeis.css`. */
defineProps<{ id: IdPapel; miniatura?: boolean }>()
</script>

<template>
  <span class="pointer-events-none absolute inset-0 block overflow-hidden" aria-hidden="true">
    <Transition name="papel">
      <span :key="id" class="papel" :data-papel="id" :data-miniatura="miniatura || undefined" />
    </Transition>
  </span>
</template>
