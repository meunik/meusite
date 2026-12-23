<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import ListaReordenavel from '@/componentes/gestos/ListaReordenavel.vue'
import { aplicacoes } from '@/sistema/registro'
import { useJanelasStore } from '@/stores/janelas'
import { usePreferenciasStore } from '@/stores/preferencias'
import Bandeja from './Bandeja.vue'
import BotaoDeMenu from './BotaoDeMenu.vue'
import ItemDaBarra from './ItemDaBarra.vue'
import { daBarra, emOrdem } from './listas'
import { useEsmaecer } from './useEsmaecer'
import { useMoldura } from './useMoldura'

/** Um componente só: barra de tarefas, dock ou lançador, conforme a pele. */
const janelas = useJanelasStore()
const preferencias = usePreferenciasStore()
const pele = useMoldura()

const itens = computed(() => emOrdem(preferencias.ordemDaBarra, daBarra(aplicacoes, janelas.janelas)))
const emPe = computed(() => pele.value.barra.lado === 'esquerda')
const flutuante = computed(() => pele.value.barra.formato === 'flutuante')
const { mascara, medir } = useEsmaecer(useTemplateRef<{ $el: HTMLElement }>('lista'), () => emPe.value)

const formato = computed(() => {
  if (emPe.value) return 'w-(--espessura-barra) h-full flex-col py-2'
  if (flutuante.value) return 'h-(--espessura-barra) m-(--margem-barra) max-w-full justify-self-center px-2 shadow-flutuante'
  return 'h-(--espessura-barra) w-full px-1'
})
</script>

<template>
  <nav
    aria-label="Barra de aplicativos"
    class="relative z-(--z-barra) flex min-h-0 min-w-0 items-center gap-1 rounded-barra bg-(--fundo-barra) backdrop-blur-xl select-none"
    :class="formato"
  >
    <!-- Os dois lados crescem igual: os itens ficam no centro da tela, com ou sem bandeja. -->
    <div v-if="pele.barra.bandeja" class="flex-1 max-md:hidden" />
    <BotaoDeMenu :class="{ 'order-last': pele.botaoDeMenu.posicao === 'fim' && emPe }" />
    <ListaReordenavel
      ref="lista"
      :itens="itens"
      :chave="(app) => app.id"
      :rotulo="(app) => app.titulo"
      :orientacao="emPe ? 'vertical' : 'horizontal'"
      nome="Aplicativos na barra"
      class="flex min-h-0 min-w-0 items-center gap-1.5 [scrollbar-width:none]"
      :class="[emPe ? 'w-full flex-1 flex-col overflow-y-auto' : 'h-full max-md:flex-1', { 'overflow-x-auto': !flutuante && !emPe }]"
      :style="mascara"
      @scroll.passive="medir"
      @reordenar="preferencias.definirOrdemDaBarra"
    >
      <template #item="{ item, arrastando }">
        <ItemDaBarra :app="item" :class="{ 'bg-campo! shadow-flutuante': arrastando }" />
      </template>
    </ListaReordenavel>
    <div v-if="pele.barra.bandeja" class="flex h-full justify-end md:flex-1">
      <Bandeja relogio="pilha" />
    </div>
  </nav>
</template>
