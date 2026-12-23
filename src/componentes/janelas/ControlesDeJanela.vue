<script setup lang="ts">
import { computed } from 'vue'
import Icone from '@/componentes/base/Icone.vue'
import { useAmbiente } from '@/composables/useAmbiente'
import { usePele } from '@/composables/usePele'
import { useJanelasStore } from '@/stores/janelas'
import type { BotaoDeJanela, Janela } from '@/tipos/sistema'

const { janela } = defineProps<{ janela: Janela }>()

const store = useJanelasStore()
const pele = usePele()
const { ehCelular } = useAmbiente()

const formato = computed(() => pele.value.janela.formato)
const ativa = computed(() => store.ativa?.id === janela.id)

/** No celular a janela já ocupa tudo: maximizar não teria efeito. */
const botoes = computed(() => pele.value.janela.ordem
  .filter((acao) => acao !== 'maximizar' || !ehCelular.value)
  .map((acao) => ({ acao, ...DESENHO[acao === 'maximizar' && janela.maximizada ? 'restaurar' : acao] })))

const DESENHO = {
  minimizar: { rotulo: 'Minimizar', icone: 'lucide:minus' },
  maximizar: { rotulo: 'Maximizar', icone: 'lucide:square' },
  restaurar: { rotulo: 'Restaurar', icone: 'lucide:copy' },
  fechar: { rotulo: 'Fechar', icone: 'lucide:x' }
}

/** `botao` é a área de clique; `forma`, o que se vê; `icone`, o tamanho do símbolo. */
const FORMATOS = {
  retangular: {
    grupo: 'h-full',
    botao: 'h-full w-[46px]',
    forma: 'size-full text-icone-normal group-hover/botao:bg-hover group-hover/botao:text-icone-hover',
    icone: 15
  },
  'circulo-colorido': {
    grupo: 'px-2.5',
    botao: 'size-5 max-md:size-10',
    forma: 'size-3 rounded-pilula text-principal claro:text-texto-titulo max-md:size-5',
    icone: 9
  },
  'circulo-discreto': {
    grupo: 'gap-1.5 px-2.5 max-md:gap-0',
    botao: 'size-6 max-md:size-10',
    forma: 'size-6 rounded-pilula bg-campo claro:bg-barra text-icone-normal group-hover/botao:bg-ativo group-hover/botao:text-icone-hover max-md:size-7',
    icone: 13
  }
}
const FECHAR_EM_DESTAQUE = 'group-hover/botao:bg-primario group-hover/botao:text-primario-texto'
const CORES: Record<BotaoDeJanela, string> = {
  fechar: 'bg-controle-fechar',
  minimizar: 'bg-controle-minimizar',
  maximizar: 'bg-controle-maximizar'
}
/** Janela de trás: cinza até o ponteiro chegar perto. */
const CORES_INATIVAS: Record<BotaoDeJanela, string> = {
  fechar: 'bg-campo claro:bg-barra group-hover/controles:bg-controle-fechar',
  minimizar: 'bg-campo claro:bg-barra group-hover/controles:bg-controle-minimizar',
  maximizar: 'bg-campo claro:bg-barra group-hover/controles:bg-controle-maximizar'
}

function corDaForma(acao: BotaoDeJanela) {
  if (formato.value !== 'circulo-colorido') return acao === 'fechar' ? FECHAR_EM_DESTAQUE : ''
  return ativa.value ? CORES[acao] : CORES_INATIVAS[acao]
}

function acionar(acao: BotaoDeJanela) {
  if (acao === 'maximizar') store.alternarMaximizada(janela.id)
  else store[acao](janela.id)
}
</script>

<template>
  <!-- Os gestos da barra de título (puxar, duplo clique) não valem em cima dos botões. -->
  <div
    class="group/controles flex shrink-0 items-center"
    :class="FORMATOS[formato].grupo"
    @pointerdown.stop
    @mousedown.stop
    @dblclick.stop
  >
    <button
      v-for="{ acao, rotulo, icone } in botoes"
      :key="acao"
      type="button"
      class="group/botao grid place-items-center focus-visible:-outline-offset-2"
      :class="FORMATOS[formato].botao"
      :data-acao="acao"
      :aria-label="rotulo"
      :title="rotulo"
      @click="acionar(acao)"
    >
      <span
        class="grid place-items-center transition-colors duration-(--duracao-rapida)"
        :class="[FORMATOS[formato].forma, corDaForma(acao)]"
      >
        <Icone
          :nome="icone"
          :tamanho="FORMATOS[formato].icone"
          :class="{ 'opacity-0 group-hover/controles:opacity-100 group-has-focus-visible/controles:opacity-100 max-md:opacity-100': formato === 'circulo-colorido' }"
        />
      </span>
    </button>
  </div>
</template>
