<script setup lang="ts">
import { DADOS } from '@/dados'
import SecaoDaFolha from './SecaoDaFolha.vue'

defineProps<{ titulo: string; emBloco?: boolean }>()

const { idiomas } = DADOS.curriculo
const emLinha = idiomas.map(({ idioma, nivel }) => `${idioma} (${nivel})`).join('  ·  ')
</script>

<template>
  <SecaoDaFolha id="idiomas" :titulo="titulo">
    <template v-if="emBloco">
      <p v-for="{ idioma, nivel } in idiomas" :key="idioma" class="fi-p">{{ idioma }}<span class="fi-meta"> — {{ nivel }}</span></p>
    </template>
    <p v-else class="fi-p">{{ emLinha }}</p>
  </SecaoDaFolha>
</template>
