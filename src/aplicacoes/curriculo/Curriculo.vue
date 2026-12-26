<script setup lang="ts">
import { onMounted, useTemplateRef, watch } from 'vue'
import Botao from '@/componentes/base/Botao.vue'
import { useJanelaAtual } from '@/composables/useJanelaAtual'
import { usePele } from '@/composables/usePele'
import { DADOS } from '@/dados'
import { acharApp } from '@/sistema/registro'
import { useJanelasStore } from '@/stores/janelas'
import type { ArgsApp } from '@/tipos/sistema'
import CabecalhoDoCurriculo from './componentes/CabecalhoDoCurriculo.vue'
import SecaoDoCurriculo from './componentes/SecaoDoCurriculo.vue'
import { colunas } from './secoes'

const { args } = defineProps<{ args: ArgsApp }>()

const janelas = useJanelasStore()
const rolagem = useTemplateRef<HTMLElement>('rolagem')
const atualizacao = DADOS.curriculo.configuracoes?.atualizacao
const temImpressao = acharApp('impressao') !== null
const pele = usePele()
/** No celular a data e o botão vão para o alto do aplicativo. */
useJanelaAtual().definirNoAlto({
  detalhe: atualizacao && `Atualizado em ${atualizacao}`,
  acoes: temImpressao ? [{ icone: 'lucide:printer', rotulo: 'Imprimir', aoTocar: () => janelas.abrir('impressao') }] : []
})

/** Rola só a janela (`scrollIntoView` rolaria também o que está em volta) e leva o foco junto. */
function irParaSecao() {
  const secoes = rolagem.value?.querySelectorAll<HTMLElement>('[data-secao]') ?? []
  const secao = [...secoes].find((item) => item.dataset.secao === args.secao)
  if (!rolagem.value || !secao) return
  rolagem.value.scrollTop = secao.offsetTop - 16
  secao.focus({ preventScroll: true })
}

onMounted(irParaSecao)
watch(() => args, irParaSecao, { flush: 'post' })
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <div v-if="!pele.celular" class="flex shrink-0 items-center gap-3 bg-secundario px-4 py-2 @xl:px-6">
      <p v-if="atualizacao" class="text-mini text-texto-secundario">Atualizado em {{ atualizacao }}</p>
      <Botao
        v-if="temImpressao"
        variante="primario"
        icone="lucide:printer"
        class="ml-auto max-md:min-h-11"
        @click="janelas.abrir('impressao')"
      >
        Imprimir
      </Botao>
    </div>

    <div
      ref="rolagem"
      class="rolagem relative min-h-0 flex-1 bg-principal focus-visible:-outline-offset-2"
      role="region"
      aria-label="Currículo"
      tabindex="0"
      data-foco-inicial
    >
      <div class="mx-auto flex max-w-270 flex-col gap-6 p-4 pb-8 @xl:p-6 @xl:pb-12">
        <CabecalhoDoCurriculo />
        <div class="grid gap-6 @3xl:grid-cols-[minmax(0,1fr)_18rem] @5xl:grid-cols-[minmax(0,1fr)_21rem]">
          <div v-for="(secoes, indice) in colunas" :key="indice" class="flex min-w-0 flex-col gap-6">
            <SecaoDoCurriculo v-for="secao in secoes" :key="secao.id" :secao="secao" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
