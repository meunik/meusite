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
  <ExperienciaDaFolha titulo="Trajetória" arranjo="periodo-antes" />
  <ProjetosDaFolha titulo="Projetos" />
  <div class="fi-grade">
    <HabilidadesDaFolha titulo="Competências" />
    <FormacaoDaFolha titulo="Formação" em-bloco />
  </div>
  <IdiomasDaFolha titulo="Idiomas" />
</template>
