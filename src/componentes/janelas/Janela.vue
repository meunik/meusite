<script setup lang="ts">
import { computed, onErrorCaptured, provide, useTemplateRef } from 'vue'
import Botao from '@/componentes/base/Botao.vue'
import EstadoVazio from '@/componentes/base/EstadoVazio.vue'
import { CHAVE_DA_JANELA } from '@/composables/useJanelaAtual'
import { useJanelaMovel } from '@/composables/useJanelaMovel'
import { usePele } from '@/composables/usePele'
import CabecalhoDeCelular from '@/componentes/celular/CabecalhoDeCelular.vue'
import FundoDeCelular from '@/componentes/celular/FundoDeCelular.vue'
import { useCartao } from '@/componentes/celular/useCartao'
import { materialDaJanela } from '@/sistema/fundos'
import { registrarErro } from '@/sistema/diagnostico'
import { acharApp } from '@/sistema/registro'
import { useJanelasStore } from '@/stores/janelas'
import { usePreferenciasStore } from '@/stores/preferencias'
import AlcasDeJanela from './AlcasDeJanela.vue'
import CabecalhoDeJanela from './CabecalhoDeJanela.vue'
import { aplicacaoAssincrona } from './aplicacaoAssincrona'
import { useAnimacaoDaJanela } from './useAnimacaoDaJanela'
import { useFocoDaJanela } from './useFocoDaJanela'
import type { Janela } from '@/tipos/sistema'

const { janela } = defineProps<{ janela: Janela }>()

const store = useJanelasStore()
const preferencias = usePreferenciasStore()
const pele = usePele()
const moldura = useTemplateRef<HTMLElement>('moldura')
const { movendo, iniciarArraste, iniciarRedimensionamento, aoTeclar } = useJanelaMovel(() => janela)
const { ida, jaMinimizou, movimento, aoTerminarTransicao } = useAnimacaoDaJanela(() => janela, moldura)
const { focarDentro, aoMontarAplicacao, aoReceberFoco } = useFocoDaJanela(() => janela, moldura)

const cartao = useCartao(() => janela)

const Aplicacao = aplicacaoAssincrona(janela.app)
const celular = computed(() => pele.value.celular)
const sobreposto = computed(() => !celular.value && acharApp(janela.app)?.cabecalho === 'sobreposto')
const ativa = computed(() => store.ativa?.id === janela.id)
const material = computed(() => preferencias.vestir(materialDaJanela(preferencias.fundo, ativa.value)))
const maximizada = computed(() => store.ehMaximizada(janela))
/** No celular só a da frente aparece: as outras gastariam a placa de vídeo à toa. */
const atras = computed(() => Boolean(celular.value) && !ativa.value && !janela.minimizada && janela.fase !== 'fechando')
const falhou = computed(() => store.falhas.has(janela.id))
const comMovimento = computed(() => movimento.value === 'normal')

const medidas = computed(() => {
  if (maximizada.value) return { left: '0px', top: '0px', width: '100%', height: '100%' }
  const { x, y, largura, altura } = store.naTela(janela)
  return { left: `${x}px`, top: `${y}px`, width: `${largura}px`, height: `${altura}px` }
})
const estilo = computed(() => ({
  ...medidas.value,
  zIndex: janela.z,
  '--ida-x': `${ida.value.x}px`,
  '--ida-y': `${ida.value.y}px`,
  '--subida': comMovimento.value ? '12px' : '0px'
}))

provide(CHAVE_DA_JANELA, {
  id: janela.id,
  definirTitulo: (titulo) => store.definirTitulo(janela.id, titulo),
  definirParte: (app) => store.definirParte(janela.id, app),
  definirInterna: (pagina) => store.definirInterna(janela.id, pagina),
  definirNoAlto: (conteudo) => store.definirNoAlto(janela.id, conteudo),
  aoMontarConteudo: aoMontarAplicacao,
  fechar: () => { store.fechar(janela.id) },
  ativa
})

/** O erro para aqui: o resto da página segue. */
onErrorCaptured((erro) => {
  registrarErro(erro, `aplicação ${janela.app}`)
  store.definirFalha(janela.id, true)
  return false
})
</script>

<template>
  <section
    ref="moldura"
    class="janela pointer-events-auto absolute flex flex-col focus-visible:shadow-janela-ativa focus-visible:outline-none"
    :class="celular ? 'pb-7 shadow-none' : ['bg-janela vidro', maximizada ? 'rounded-none shadow-none!' : 'rounded-janela', ativa ? 'shadow-janela-ativa' : 'shadow-janela']"
    :style="[estilo, cartao?.estilo]"
    v-bind="material"
    role="dialog"
    tabindex="-1"
    :aria-labelledby="`titulo-${janela.id}`"
    :inert="janela.minimizada || janela.fase === 'fechando' || atras || cartao !== null"
    :data-janela="janela.id"
    :data-app="janela.app"
    :data-parte="janela.parte"
    :data-ativa="ativa || undefined"
    :data-atras="atras || undefined"
    :data-cartao="cartao?.estado"
    :data-do-icone="(celular && comMovimento) || undefined"
    :data-fase="janela.fase"
    :data-minimizada="janela.minimizada || undefined"
    :data-maximizada="maximizada || undefined"
    :data-ja-minimizou="jaMinimizou || undefined"
    :data-movendo="movendo ?? undefined"
    :data-sem-viagem="!comMovimento || undefined"
    @pointerdown.capture="store.trazer(janela.id)"
    @focusin="aoReceberFoco"
    @transitionend="aoTerminarTransicao"
  >
    <FundoDeCelular v-if="celular" />
    <!-- mousedown.prevent: pegar na barra de título não tira o cursor de onde a pessoa escrevia. -->
    <CabecalhoDeCelular v-if="celular" :janela="janela" :forma="celular.cabecalho" />
    <CabecalhoDeJanela
      v-else
      :janela="janela"
      :ativa="ativa"
      :sobreposto="sobreposto"
      @pointerdown="iniciarArraste"
      @mousedown.prevent="focarDentro"
      @dblclick="store.alternarMaximizada(janela.id)"
      @keydown="aoTeclar"
    />
    <div
      class="@container relative isolate mx-(--moldura) mb-(--moldura) flex min-h-0 flex-1 flex-col overflow-hidden bg-(--miolo)"
      :class="sobreposto ? 'mt-(--moldura) rounded-[inherit]' : 'rounded-b-[inherit]'"
    >
      <EstadoVazio
        v-if="falhou || !Aplicacao"
        role="alert"
        icone="lucide:triangle-alert"
        titulo="Este aplicativo teve um problema"
        texto="O resto da página continua funcionando."
      >
        <Botao icone="lucide:rotate-ccw" @click="store.definirFalha(janela.id, false)">Tentar de novo</Botao>
      </EstadoVazio>
      <component :is="Aplicacao" v-else :args="janela.args" @vue:mounted="aoMontarAplicacao" />
    </div>
    <AlcasDeJanela v-if="!maximizada" @iniciar="iniciarRedimensionamento" />
  </section>
</template>

<style scoped src="./janela.css"></style>
