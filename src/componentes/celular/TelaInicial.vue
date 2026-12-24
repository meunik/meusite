<script setup lang="ts">
import { computed, useTemplateRef, watch } from 'vue'
import ListaReordenavel from '@/componentes/gestos/ListaReordenavel.vue'
import { useMenu } from '@/componentes/sistema/useMenu'
import { useAbertosStore } from '@/stores/abertos'
import { useJanelasStore } from '@/stores/janelas'
import { usePreferenciasStore } from '@/stores/preferencias'
import type { DefinicaoDeCelular } from '@/tipos/sistema'
import BibliotecaDeAplicativos from './BibliotecaDeAplicativos.vue'
import DockDeCelular from './DockDeCelular.vue'
import IconeNaTela from './IconeNaTela.vue'
import IndicadorDeTelas from './IndicadorDeTelas.vue'
import WidgetDoPerfil from './WidgetDoPerfil.vue'
import { itensDaTela, separar } from './naTela'
import { useGestosDoInicio } from './useGestosDoInicio'
import { usePaginas } from './usePaginas'

/** Telas lado a lado: o widget e os aplicativos (e, em algumas peles, a biblioteca). A dock fica parada embaixo. */
const { forma } = defineProps<{ forma: DefinicaoDeCelular }>()

const TELAS = 2
const janelas = useJanelasStore()
const preferencias = usePreferenciasStore()
const { aberto, puxada } = useMenu()
const abertos = useAbertosStore()
const rodape = useTemplateRef<HTMLElement>('rodape')

/** A biblioteca não tem dock: ela sai junto com a última tela. */
const telas = usePaginas(useTemplateRef<HTMLElement>('rolo'), (posicao) => {
  rodape.value!.style.translate = `${-100 * Math.max(0, posicao - TELAS + 1)}%`
})
const { pagina, rolando, aoRolar } = telas
const aoApertar = useGestosDoInicio(() => forma, telas)
watch(() => abertos.pedidoDeInicio, () => telas.ir(0))

const partes = computed(() => separar(itensDaTela, preferencias))

/** Some por trás do aplicativo e dos cartões, e dá lugar à lista conforme o dedo a puxa. */
const escondida = computed(() => Boolean(janelas.ativa) || abertos.emUso)
const opacidade = computed(() => 1 - (puxada.value ?? (aberto.value ? 1 : 0)))
</script>

<template>
  <div
    data-tela-inicial
    class="absolute inset-0 z-(--z-icones) transition-[opacity,scale,visibility] duration-(--duracao-media) ease-suave"
    :class="{ 'invisible scale-94 opacity-0!': escondida }"
    :style="{ opacity: opacidade, transitionDuration: puxada === null ? undefined : '0s' }"
    @pointerdown="aoApertar"
  >
    <div ref="rolo" class="flex size-full touch-pan-x snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none]" @scroll.passive="aoRolar">
      <div class="tela pt-[9vh]"><WidgetDoPerfil /></div>
      <div class="tela pt-6">
        <ListaReordenavel
          :itens="partes.grade"
          :chave="(item) => item.id"
          :rotulo="(item) => item.titulo"
          nome="Aplicativos na tela inicial"
          orientacao="grade"
          class="grid auto-rows-[108px] grid-cols-4 min-[480px]:grid-cols-[repeat(auto-fill,minmax(80px,1fr))]"
          @reordenar="preferencias.definirOrdemDosIcones"
        >
          <template #item="{ item }">
            <IconeNaTela :item="item" :data-barra-app="item.id"><span class="sobre-papel">{{ item.titulo }}</span></IconeNaTela>
          </template>
        </ListaReordenavel>
      </div>
      <BibliotecaDeAplicativos v-if="forma.lista === 'biblioteca'" class="tela" />
    </div>
    <div ref="rodape" class="absolute inset-x-0 bottom-0 touch-none px-4 pb-8">
      <IndicadorDeTelas :total="TELAS" :atual="pagina" :rolando="rolando" :forma="forma.indicador" @ir="telas.ir" />
      <DockDeCelular :apps="partes.dock" :com-fundo="forma.dockComFundo" />
    </div>
  </div>
</template>

<style scoped>
.tela { width: 100%; height: 100%; flex-shrink: 0; scroll-snap-align: start; scroll-snap-stop: always; padding-inline: 16px; padding-bottom: 148px; }
</style>
