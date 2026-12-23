<script setup lang="ts">
import CabecalhoDaFolha from '../pecas/CabecalhoDaFolha.vue'
import ExperienciaDaFolha from '../pecas/ExperienciaDaFolha.vue'
import FormacaoDaFolha from '../pecas/FormacaoDaFolha.vue'
import HabilidadesDaFolha from '../pecas/HabilidadesDaFolha.vue'
import IdiomasDaFolha from '../pecas/IdiomasDaFolha.vue'
import ProjetosDaFolha from '../pecas/ProjetosDaFolha.vue'
import ResumoDaFolha from '../pecas/ResumoDaFolha.vue'
</script>

<template>
  <CabecalhoDaFolha contato-em-coluna />
  <ResumoDaFolha titulo="Resumo" />
  <HabilidadesDaFolha titulo="Competências" />
  <ExperienciaDaFolha titulo="Experiência" arranjo="corrido" />
  <ProjetosDaFolha titulo="Projetos" />
  <div class="fi-grade">
    <FormacaoDaFolha titulo="Formação" />
    <IdiomasDaFolha titulo="Idiomas" />
  </div>
</template>
