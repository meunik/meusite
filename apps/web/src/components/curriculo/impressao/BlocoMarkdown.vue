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
  margin: 0 0 3pt;
}
.md :deep(h4) {
  font-size: 9.5pt;
  font-weight: 700;
  margin: 4pt 0 2pt;
}
.md :deep(p) {
  margin: 0 0 3pt;
}
.md :deep(ul) {
  margin: 2pt 0 3pt;
  padding-left: 13pt;
}
.md :deep(li) {
  margin-bottom: 1.5pt;
}
.md :deep(a) {
  color: inherit;
  text-decoration: none;
}
.md :deep(strong) {
  font-weight: 700;
}
</style>
