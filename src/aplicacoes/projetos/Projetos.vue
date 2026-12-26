<script setup lang="ts">
import { nextTick, onMounted, ref, useTemplateRef, watch } from 'vue'
import EstadoVazio from '@/componentes/base/EstadoVazio.vue'
import Secao from '@/componentes/base/Secao.vue'
import CartaoDeAplicacao from './componentes/CartaoDeAplicacao.vue'
import CartaoDeProjeto from './componentes/CartaoDeProjeto.vue'
import ListaDeCartoes from './componentes/ListaDeCartoes.vue'
import ProjetosDeTrabalho from './componentes/ProjetosDeTrabalho.vue'
import { projetos, semProjeto } from './lista'
import type { ArgsApp } from '@/tipos/sistema'
import { simples } from '@/utilitarios/simples'

/** O que o Marcos fez: os projetos dele, as aplicações que estão no ar e os sistemas em que atuou no trabalho. */
const { args = {} } = defineProps<{ args?: ArgsApp }>()

const rolagem = useTemplateRef<HTMLElement>('rolagem')
/** As empresas que o visitante recolheu. */
const recolhidas = ref(new Set<string>())

/** Leva até os projetos de uma empresa (`projetos.empresa`, no link ou no Currículo). Rola só esta janela. */
async function irParaEmpresa() {
  if (typeof args.empresa !== 'string') return
  const pedida = simples(args.empresa)
  const secao = [...rolagem.value?.querySelectorAll<HTMLElement>('[data-empresa]') ?? []].find((item) => simples(item.dataset.empresa ?? '') === pedida)
  if (!rolagem.value || !secao) return
  recolhidas.value.delete(secao.dataset.empresa ?? '')
  await nextTick()
  // Os cartões do alto medem o maior deles antes de assumir o tamanho: a posição só vale depois disso.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (!rolagem.value) return
    // `offsetTop`, e não a posição na tela: a janela que está abrindo ainda está menor do que vai ficar.
    rolagem.value.scrollTop = secao.offsetTop - 16
    secao.focus({ preventScroll: true })
  }))
}

onMounted(irParaEmpresa)
watch(() => args, irParaEmpresa, { flush: 'post' })
</script>

<template>
  <EstadoVazio v-if="!projetos.length && !semProjeto.length" icone="app:projetos" titulo="Nenhum projeto nos dados." />
  <div
    v-else
    ref="rolagem"
    role="region"
    aria-label="Projetos e aplicações"
    tabindex="0"
    data-foco-inicial
    class="rolagem relative min-h-0 flex-1 p-4 focus-visible:-outline-offset-2 @xl:p-6"
  >
    <div class="flex flex-col gap-6">
      <!-- Sem título: a página já se chama Projetos. -->
      <ListaDeCartoes v-if="projetos.length">
        <CartaoDeProjeto v-for="projeto in projetos" :key="projeto.nome" :projeto="projeto" />
      </ListaDeCartoes>
      <Secao v-if="semProjeto.length" titulo="Aplicações no ar">
        <ListaDeCartoes>
          <CartaoDeAplicacao v-for="publicada in semProjeto" :key="publicada.app.id" v-bind="publicada" />
        </ListaDeCartoes>
      </Secao>
      <ProjetosDeTrabalho v-model:recolhidas="recolhidas" />
    </div>
  </div>
</template>
