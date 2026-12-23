<script setup lang="ts">
import { computed } from 'vue'
import MenuDeContexto from '@/componentes/base/MenuDeContexto.vue'
import { useAmbiente } from '@/composables/useAmbiente'
import { useJanelasStore } from '@/stores/janelas'
import { usePreferenciasStore } from '@/stores/preferencias'
import type { DefinicaoApp } from '@/tipos/aplicacoes'
import { opcoesDoItem } from './acoesDoItem'
import type { AcaoDoItem } from './acoesDoItem'
import { estaFixo } from './listas'
import { useMoldura } from './useMoldura'

/** Botão direito num item da barra: o que dá para fazer com a janela dele e com o lugar dele na barra. */
const { app } = defineProps<{ app: DefinicaoApp; ancora: HTMLElement }>()
defineEmits<{ fechar: [] }>()

const janelas = useJanelasStore()
const preferencias = usePreferenciasStore()
const pele = useMoldura()
const { ehCelular } = useAmbiente()

const estado = computed(() => janelas.retratos.find((janela) => janela.app === app.id)?.estado ?? null)
const opcoes = computed(() => opcoesDoItem(estado.value, estaFixo(app, preferencias.fixacaoTrocada), ehCelular.value))

function fazer(acao: AcaoDoItem) {
  if (acao === 'fixar' || acao === 'desafixar') preferencias.alternarFixacao(app.id)
  else janelas[acao](app.id)
}
</script>

<template>
  <MenuDeContexto
    :nome="app.titulo"
    :opcoes="opcoes"
    :ancora="ancora"
    :lado="pele.barra.lado === 'esquerda' ? 'direita' : 'cima'"
    @escolher="fazer"
    @fechar="$emit('fechar')"
  />
</template>
