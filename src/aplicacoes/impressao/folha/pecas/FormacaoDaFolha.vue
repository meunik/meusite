<script setup lang="ts">
import { DADOS } from '@/dados'
import SecaoDaFolha from './SecaoDaFolha.vue'

defineProps<{ titulo: string; emBloco?: boolean }>()

const { formacao } = DADOS.curriculo
</script>

<template>
  <SecaoDaFolha id="formacao" :titulo="titulo">
    <template v-for="{ curso, instituicao, periodo } in formacao" :key="curso">
      <div v-if="emBloco" class="fi-item">
        <p class="fi-forte">{{ curso }}</p>
        <p class="fi-p">{{ instituicao }}</p>
        <p class="fi-p fi-meta">{{ periodo }}</p>
      </div>
      <p v-else class="fi-p"><strong>{{ curso }}</strong> — {{ instituicao }}<span class="fi-meta"> · {{ periodo }}</span></p>
    </template>
  </SecaoDaFolha>
</template>
