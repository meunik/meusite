<script setup lang="ts">
import MarkdownViewer from '../MarkdownViewer.vue'

defineProps({
  dados: {
    type: Object,
    required: true
  }
})
</script>

<template>
<div v-if="dados.readme" class="flex flex-col gap-2 border-b border-borda-destaque pb-4">
  <h3 class="flex flex-wrap items-center gap-1 text-[12px] font-light text-texto-principal">
    <span>meunik</span>
    <span class="text-texto-destaque">/</span>
    <span class="font-normal">README</span>
    <span class="text-texto-destaque">.md</span>
  </h3>
  <div class="bg-secundario p-4 rounded">
    <MarkdownViewer :conteudo="dados.readme" />
  </div>
</div>
</template>
