<script setup lang="ts">
import TextoMarcado from '@/componentes/conteudo/TextoMarcado.vue'
import { DADOS } from '@/dados'
import SecaoDaFolha from './SecaoDaFolha.vue'

defineProps<{ titulo?: string }>()

const { resumo } = DADOS.curriculo.informacoesPessoais
</script>

<template>
  <SecaoDaFolha id="resumo" :titulo="titulo">
    <TextoMarcado marca="p" class="fi-p" :texto="resumo" />
  </SecaoDaFolha>
</template>
