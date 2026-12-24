<script setup lang="ts">
import { computed } from 'vue'
import ListaReordenavel from '@/componentes/gestos/ListaReordenavel.vue'
import AtalhoDeAplicativo from '@/componentes/sistema/AtalhoDeAplicativo.vue'
import { useMenu } from '@/componentes/sistema/useMenu'
import { useRelogio } from '@/composables/useRelogio'
import { aplicacoes } from '@/sistema/registro'
import { useJanelasStore } from '@/stores/janelas'
import { usePreferenciasStore } from '@/stores/preferencias'
import type { DefinicaoDeCelular } from '@/tipos/sistema'
import BotaoDeBusca from './BotaoDeBusca.vue'
import DockDeCelular from './DockDeCelular.vue'
import { separar } from './naTela'
import { useDeslizar } from './useDeslizar'

/** A tela inicial nunca rola: os ícones cabem mesmo no menor celular, e o deslizar fica livre para a lista de aplicativos. */
const { forma } = defineProps<{ forma: DefinicaoDeCelular }>()

const janelas = useJanelasStore()
const preferencias = usePreferenciasStore()
const { abrirMenu } = useMenu()
const { data } = useRelogio()

const partes = computed(() => separar(aplicacoes, preferencias, forma.naDock))
const aoApertar = useDeslizar({
  cima: () => { if (forma.lista === 'gaveta') abrirMenu() },
  esquerda: () => { if (forma.lista === 'biblioteca') abrirMenu() }
})

/** Com um aplicativo na frente a tela inicial some: o vidro dele deixaria ver os ícones. */
const estado = computed(() => (janelas.ativa ? 'invisible scale-95 opacity-0 transition-[opacity,scale,visibility]' : 'transition-[opacity,scale]'))
</script>

<template>
  <div
    data-tela-inicial
    class="absolute inset-0 z-(--z-icones) flex touch-pinch-zoom flex-col gap-4 px-4 pt-6 pb-4 duration-(--duracao-media) ease-suave"
    :class="estado"
    @pointerdown="aoApertar"
  >
    <p v-if="forma.comData" class="px-2 text-grande text-texto-sobre-papel sobre-papel first-letter:uppercase">{{ data }}</p>
    <ListaReordenavel
      :itens="partes.grade"
      :chave="(app) => app.id"
      :rotulo="(app) => app.titulo"
      nome="Aplicativos na tela inicial"
      orientacao="grade"
      class="grid auto-rows-[100px] grid-cols-[repeat(auto-fill,minmax(80px,1fr))]"
      :class="forma.comData ? 'mt-auto' : 'mb-auto'"
      @reordenar="preferencias.definirOrdemDosIcones"
    >
      <template #item="{ item }">
        <AtalhoDeAplicativo :app="item" lugar="celular" :data-barra-app="item.id" @click="janelas.abrir(item.id)">
          <span class="sobre-papel">{{ item.titulo }}</span>
        </AtalhoDeAplicativo>
      </template>
    </ListaReordenavel>
    <BotaoDeBusca :formato="forma.busca" />
    <DockDeCelular :apps="partes.dock" :com-fundo="forma.dockComFundo" />
  </div>
</template>
