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
  <CabecalhoDaFolha />
  <ResumoDaFolha titulo="Resumo" />
  <HabilidadesDaFolha titulo="Competências" em-bloco separador=" · " />
  <ExperienciaDaFolha titulo="Experiência" arranjo="periodo-ao-lado" />
  <div class="fi-grade">
    <ProjetosDaFolha titulo="Projetos" />
    <FormacaoDaFolha titulo="Formação" em-bloco />
  </div>
  <IdiomasDaFolha titulo="Idiomas" />
</template>
