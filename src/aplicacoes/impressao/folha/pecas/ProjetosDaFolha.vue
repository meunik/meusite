<script setup lang="ts">
import LinkExterno from '@/componentes/base/LinkExterno.vue'
import { DADOS } from '@/dados'
import type { EstiloDeStack } from '../secoes'
import SecaoDaFolha from './SecaoDaFolha.vue'
import StackDaFolha from './StackDaFolha.vue'

defineProps<{ titulo: string; stack?: EstiloDeStack }>()

const { projetos } = DADOS.curriculo
</script>

<template>
  <SecaoDaFolha id="projetos" :titulo="titulo">
    <div v-for="projeto in projetos" :key="projeto.nome" class="fi-item">
      <p class="fi-p">
        <strong><LinkExterno :endereco="projeto.url" :rotulo="projeto.nome" /></strong>
        <template v-if="projeto.descricao">: {{ projeto.descricao }}</template>
      </p>
      <StackDaFolha :icones="projeto.tecnologias" :estilo="stack" />
    </div>
  </SecaoDaFolha>
</template>
