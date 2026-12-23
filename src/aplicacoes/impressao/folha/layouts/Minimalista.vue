<script setup lang="ts">
import CabecalhoDaFolha from '../pecas/CabecalhoDaFolha.vue'
import ExperienciaDaFolha from '../pecas/ExperienciaDaFolha.vue'
import FormacaoDaFolha from '../pecas/FormacaoDaFolha.vue'
import HabilidadesDaFolha from '../pecas/HabilidadesDaFolha.vue'
import IdiomasDaFolha from '../pecas/IdiomasDaFolha.vue'
import ProjetosDaFolha from '../pecas/ProjetosDaFolha.vue'
import ResumoDaFolha from '../pecas/ResumoDaFolha.vue'

const STACK = { separador: ', ' }
</script>

<template>
  <CabecalhoDaFolha />
  <ResumoDaFolha />
  <ExperienciaDaFolha titulo="Experiência" arranjo="periodo-ao-lado" :stack="STACK" />
  <HabilidadesDaFolha titulo="Competências" />
  <ProjetosDaFolha titulo="Projetos" :stack="STACK" />
  <div class="fi-grade">
    <FormacaoDaFolha titulo="Formação" em-bloco />
    <IdiomasDaFolha titulo="Idiomas" em-bloco />
  </div>
</template>
