<script setup lang="ts">
/** As linhas finas que mostram, à esquerda, dentro de quais pastas o item está. */
defineProps<{ nivel: number }>()
</script>

<template>
  <span
    v-for="i in nivel"
    :key="i"
    aria-hidden="true"
    class="pointer-events-none absolute inset-y-0 z-1 border-l border-borda-secundaria"
    :style="{ left: `${3 + i * 12}px` }"
  />
</template>
