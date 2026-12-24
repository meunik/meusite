<script setup lang="ts">
import { usePreferenciasStore } from '@/stores/preferencias'
import GrupoDeAjuste from '../componentes/GrupoDeAjuste.vue'
import MiniaturaDaTela from '../componentes/MiniaturaDaTela.vue'
import { opcoesDeSistema, peleDaOpcao } from '../opcoes'
import { useTelaAtual } from '../useTelaAtual'

const preferencias = usePreferenciasStore()
const tela = useTelaAtual()
</script>

<template>
  <GrupoDeAjuste
    titulo="Aparência do sistema"
    detalhe="Muda a barra, os botões das janelas, o menu e esta tela"
    icone="lucide:monitor"
    :colunas="2"
    :opcoes="opcoesDeSistema"
    :atual="preferencias.preferenciaDePele"
    @escolher="preferencias.definirPele"
  >
    <template #previa="{ id }"><MiniaturaDaTela v-bind="tela" :pele="peleDaOpcao(id)" /></template>
  </GrupoDeAjuste>
</template>
