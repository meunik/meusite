<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import Botao from '@/componentes/base/Botao.vue'
import Carregando from '@/componentes/base/Carregando.vue'
import EstadoVazio from '@/componentes/base/EstadoVazio.vue'
import { useEditorStore } from '../stores/editor'
import { useSalvamentoStore } from '../stores/salvamento'
import type { Aba } from '../tipos'
import { ABA_DE_BOAS_VINDAS } from './abas'
import DocumentoAberto from './DocumentoAberto.vue'
import IconeDaAba from './IconeDaAba.vue'
import SalvarArquivo from './SalvarArquivo.vue'
import { useSessaoStore } from './sessao'

const editor = useEditorStore()
const sessao = useSessaoStore()
const salvamento = useSalvamentoStore()

/**
 * O que já foi mostrado continua montado, por ordem de abertura e à parte da faixa de abas: trocar de aba
 * ou reordenar não mexe no DOM, então nenhum quadro recarrega e a rolagem de cada arquivo fica onde estava.
 */
const mostrados = ref<string[]>([])
watch(() => editor.principal, (caminho) => {
  if (caminho !== null && !mostrados.value.includes(caminho)) mostrados.value.push(caminho)
}, { immediate: true, flush: 'sync' })
watch(() => editor.abas.map((aba) => aba.caminho), (abertos) => {
  mostrados.value = mostrados.value.filter((caminho) => abertos.includes(caminho))
})

const aoLado = computed(() => editor.abas.find(({ caminho }) => caminho === editor.lado) ?? null)

const documentos = computed<Aba[]>(() => {
  const porCaminho = new Map(editor.abas.map((aba) => [aba.caminho, aba]))
  return mostrados.value.flatMap((caminho) => porCaminho.get(caminho) ?? [])
})
</script>

<template>
  <!-- `isolate`: as camadas dos documentos (a calha dos números) não passam por cima da divisa do painel. -->
  <div class="relative isolate flex min-h-0 flex-1 flex-col bg-principal @2xl:flex-row">
    <div class="flex min-h-0 min-w-0 flex-1 flex-col" @focusin="editor.focarArea(false)" @pointerdown="editor.focarArea(false)">
      <DocumentoAberto v-for="aba in documentos" v-show="aba.caminho === editor.principal" :key="aba.caminho" :aba="aba" />
      <template v-if="editor.principal === null">
        <Carregando v-if="sessao.esperando" :texto="sessao.trazendo ? 'Abrindo arquivos…' : 'Carregando repositórios…'" class="flex-1" />
        <EstadoVazio v-else icone="app:vscode" titulo="Nenhum arquivo aberto" texto="Escolha um no Explorador, ou dê dois cliques aqui para criar um." @dblclick.self="salvamento.criarRascunho()">
          <Botao data-foco-inicial @click="editor.abrir(ABA_DE_BOAS_VINDAS)">Abrir a página de boas-vindas</Botao>
        </EstadoVazio>
      </template>
    </div>
    <!-- A área ao lado; na janela estreita ela vai para baixo. -->
    <section
      v-if="aoLado"
      :aria-label="`Ao lado: ${aoLado.titulo}`"
      class="flex min-h-0 min-w-0 flex-1 flex-col border-t border-borda-secundaria @2xl:border-t-0 @2xl:border-l"
      @focusin="editor.focarArea(true)"
      @pointerdown="editor.focarArea(true)"
    >
      <header class="flex h-9 shrink-0 items-center gap-2 bg-secundario pr-1 pl-3 text-aba-texto-ativo">
        <IconeDaAba :aba="aoLado" />
        <span class="min-w-0 flex-1 truncate">{{ aoLado.titulo }}</span>
        <Botao variante="fantasma" tamanho="pequeno" icone="lucide:x" rotulo="Fechar a área ao lado" @click="editor.fecharLado()" @focusin.stop @pointerdown.stop />
      </header>
      <DocumentoAberto :key="aoLado.caminho" :aba="aoLado" ao-lado />
    </section>
    <SalvarArquivo v-if="salvamento.pedido" :key="salvamento.pedido.caminho" :pedido="salvamento.pedido" />
  </div>
</template>
