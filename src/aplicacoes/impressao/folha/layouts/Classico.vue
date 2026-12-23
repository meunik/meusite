<script setup lang="ts">
import CabecalhoDaFolha from '../pecas/CabecalhoDaFolha.vue'
import ExperienciaDaFolha from '../pecas/ExperienciaDaFolha.vue'
import FormacaoDaFolha from '../pecas/FormacaoDaFolha.vue'
import HabilidadesDaFolha from '../pecas/HabilidadesDaFolha.vue'
import IdiomasDaFolha from '../pecas/IdiomasDaFolha.vue'
import ProjetosDaFolha from '../pecas/ProjetosDaFolha.vue'
import ResumoDaFolha from '../pecas/ResumoDaFolha.vue'

const STACK = { rotulo: 'Stack: ' }
</script>

<template>
  <CabecalhoDaFolha />
  <ResumoDaFolha titulo="Resumo" />
  <HabilidadesDaFolha titulo="Competências Técnicas" />
  <ExperienciaDaFolha titulo="Experiência Profissional" arranjo="juntos" :stack="STACK" />
  <ProjetosDaFolha titulo="Projetos" :stack="STACK" />
  <FormacaoDaFolha titulo="Formação Acadêmica" />
  <IdiomasDaFolha titulo="Idiomas" />
</template>
