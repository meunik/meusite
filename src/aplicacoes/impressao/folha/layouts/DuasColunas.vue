<script setup lang="ts">
import ContatoDaFolha from '../pecas/ContatoDaFolha.vue'
import ExperienciaDaFolha from '../pecas/ExperienciaDaFolha.vue'
import FormacaoDaFolha from '../pecas/FormacaoDaFolha.vue'
import HabilidadesDaFolha from '../pecas/HabilidadesDaFolha.vue'
import IdiomasDaFolha from '../pecas/IdiomasDaFolha.vue'
import NomeDaFolha from '../pecas/NomeDaFolha.vue'
import ProjetosDaFolha from '../pecas/ProjetosDaFolha.vue'
import ResumoDaFolha from '../pecas/ResumoDaFolha.vue'
import SecaoDaFolha from '../pecas/SecaoDaFolha.vue'

const STACK = { rotulo: 'Stack: ' }
</script>

<template>
  <div class="fi-colunas">
    <aside class="fi-lateral">
      <header><NomeDaFolha /></header>
      <SecaoDaFolha titulo="Contato"><ContatoDaFolha em-coluna /></SecaoDaFolha>
      <HabilidadesDaFolha titulo="Competências" em-bloco />
      <FormacaoDaFolha titulo="Formação" em-bloco />
      <IdiomasDaFolha titulo="Idiomas" em-bloco />
    </aside>
    <div class="fi-principal">
      <ResumoDaFolha titulo="Resumo" />
      <ExperienciaDaFolha titulo="Experiência Profissional" arranjo="empilhado" :stack="STACK" />
      <ProjetosDaFolha titulo="Projetos" :stack="STACK" />
    </div>
  </div>
</template>
