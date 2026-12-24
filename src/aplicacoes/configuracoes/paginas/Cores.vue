<script setup lang="ts">
import { usePreferenciasStore } from '@/stores/preferencias'
import GrupoDeAjuste from '../componentes/GrupoDeAjuste.vue'
import MiniaturaDaTela from '../componentes/MiniaturaDaTela.vue'
import { opcoesDeTema } from '../opcoes'
import { useTelaAtual } from '../useTelaAtual'

const preferencias = usePreferenciasStore()
const tela = useTelaAtual()
</script>

<template>
  <GrupoDeAjuste
    titulo="Tema"
    detalhe="As cores da área de trabalho, das janelas e do chat"
    icone="lucide:palette"
    :opcoes="opcoesDeTema"
    :atual="preferencias.tema"
    @escolher="preferencias.definirTema"
  >
    <template #previa="{ id }"><MiniaturaDaTela v-bind="tela" :tema="id" /></template>
  </GrupoDeAjuste>
</template>
