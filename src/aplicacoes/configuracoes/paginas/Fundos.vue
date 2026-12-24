<script setup lang="ts">
import { computed } from 'vue'
import { usePele } from '@/composables/usePele'
import { usePreferenciasStore } from '@/stores/preferencias'
import GrupoDeAjuste from '../componentes/GrupoDeAjuste.vue'
import MiniaturaDaTela from '../componentes/MiniaturaDaTela.vue'
import { fundoDaOpcao, opcoesDeFundo } from '../opcoes'
import { useTelaAtual } from '../useTelaAtual'

const preferencias = usePreferenciasStore()
const pele = usePele()
const tela = useTelaAtual()
const opcoes = computed(() => opcoesDeFundo(pele.value))
</script>

<template>
  <GrupoDeAjuste
    titulo="Transparência"
    detalhe="O que se vê através das janelas, da barra e dos menus"
    icone="lucide:layers"
    :opcoes="opcoes"
    :atual="preferencias.preferenciaDeFundo"
    @escolher="preferencias.definirFundo"
  >
    <template #previa="{ id }"><MiniaturaDaTela v-bind="tela" :fundo="fundoDaOpcao(id, pele)" /></template>
  </GrupoDeAjuste>
</template>
