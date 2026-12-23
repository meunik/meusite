<script setup lang="ts">
import { computed } from 'vue'
import { useJanelasStore } from '@/stores/janelas'
import type { DefinicaoApp } from '@/tipos/aplicacoes'
import IconeDoAplicativo from './IconeDoAplicativo.vue'
import { useMoldura } from './useMoldura'

const { app } = defineProps<{ app: DefinicaoApp }>()

const janelas = useJanelasStore()
const pele = useMoldura()

const janela = computed(() => janelas.janelas.find((item) => item.app === app.id && item.fase !== 'fechando'))
const ativa = computed(() => Boolean(janela.value) && janelas.ativa?.id === janela.value?.id)
const estado = computed<'aberta' | 'minimizada' | 'ativa' | null>(() => {
  if (!janela.value) return null
  if (ativa.value) return 'ativa'
  return janela.value.minimizada ? 'minimizada' : 'aberta'
})

/** Lugar do sinal e tamanho dele em aberta, minimizada e ativa: o estado não depende só da cor. */
const INDICADORES = {
  traco: { lugar: 'bottom-0.5 left-1/2 h-[3px] -translate-x-1/2', aberta: 'w-2', minimizada: 'w-1', ativa: 'w-5' },
  ponto: { lugar: '-bottom-1.5 left-1/2 h-1 -translate-x-1/2', aberta: 'w-1', minimizada: 'w-1 opacity-50', ativa: 'w-2.5' },
  lateral: { lugar: '-left-2 top-1/2 w-1 -translate-y-1/2', aberta: 'h-2', minimizada: 'h-1', ativa: 'h-6' }
}
const indicador = computed(() => INDICADORES[pele.value.barra.indicador])
const peca = computed(() =>
  pele.value.itensComPeca
    ? 'size-11 max-md:size-10 origin-bottom rounded-grande bg-secundario shadow-leve hover:-translate-y-1 hover:scale-112'
    : ['size-10 rounded-medio hover:bg-hover max-md:size-11', { 'size-12': pele.value.barra.lado === 'esquerda', 'bg-ativo': ativa.value }]
)
</script>

<template>
  <button
    type="button"
    :data-barra-app="app.id"
    :data-estado="estado"
    :aria-label="estado ? `${app.titulo}, ${estado}` : app.titulo"
    :title="app.titulo"
    aria-haspopup="menu"
    class="relative grid shrink-0 place-items-center transition duration-(--duracao-rapida) ease-suave hover:text-icone-hover"
    :class="[peca, ativa ? 'text-icone-ativo' : 'text-icone-normal']"
    @click="janelas.acionarNaBarra(app.id)"
  >
    <IconeDoAplicativo :app="app" :tamanho="pele.barra.lado === 'esquerda' ? 28 : 24" />
    <span
      v-if="estado"
      aria-hidden="true"
      class="absolute rounded-pilula transition-all duration-(--duracao-media) ease-suave"
      :class="[indicador.lugar, indicador[estado], ativa ? 'bg-destaque' : 'bg-icone-normal']"
    />
  </button>
</template>
