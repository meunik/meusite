<script setup lang="ts">
import PapelDeParede from '@/componentes/sistema/PapelDeParede.vue'
import { usePreferenciasStore } from '@/stores/preferencias'
import GrupoDeAjuste from '../componentes/GrupoDeAjuste.vue'
import { opcoesDePapel } from '../opcoes'

const preferencias = usePreferenciasStore()
</script>

<template>
  <GrupoDeAjuste
    titulo="Imagem de fundo"
    detalhe="Aparece na área de trabalho e na tela de bloqueio, com as cores do tema"
    icone="lucide:image"
    :opcoes="opcoesDePapel"
    :atual="preferencias.papel"
    @escolher="preferencias.definirPapel"
  >
    <template #previa="{ id }"><PapelDeParede :id="id" miniatura /></template>
  </GrupoDeAjuste>
</template>
