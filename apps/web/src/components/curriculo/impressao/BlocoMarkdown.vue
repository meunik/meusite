<script setup lang="ts">
import { mdBlock } from '@/composables/useCurriculoImpressao'

const props = defineProps<{ texto?: string | null }>()
</script>

<template>
  <div v-if="texto" class="md" v-html="mdBlock(texto)"></div>
</template>

<style scoped>
.md :deep(h3) {
  font-size: 11pt;
  font-weight: 700;
  margin: 0 0 2pt;
}
.md :deep(h4) {
  font-size: 9.5pt;
  font-weight: 700;
  margin: 3pt 0 1pt;
}
.md :deep(p) {
  margin: 0 0 2pt;
}
.md :deep(ul) {
  margin: 1pt 0 2pt;
  padding-left: 12pt;
}
.md :deep(li) {
  margin-bottom: 1pt;
}
.md :deep(a) {
  color: inherit;
  text-decoration: none;
}
.md :deep(strong) {
  font-weight: 700;
}
</style>
