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
watch(() => editor.ativa, (caminho) => {
  if (caminho !== null && !mostrados.value.includes(caminho)) mostrados.value.push(caminho)
}, { immediate: true, flush: 'sync' })
watch(() => editor.abas.map((aba) => aba.caminho), (abertos) => {
  mostrados.value = mostrados.value.filter((caminho) => abertos.includes(caminho))
})

const documentos = computed<Aba[]>(() => {
  const porCaminho = new Map(editor.abas.map((aba) => [aba.caminho, aba]))
  return mostrados.value.flatMap((caminho) => porCaminho.get(caminho) ?? [])
})
</script>

<template>
  <!-- `isolate`: as camadas dos documentos (a calha dos números) não passam por cima da divisa do painel. -->
  <div class="relative isolate flex min-h-0 flex-1 flex-col bg-principal">
    <DocumentoAberto v-for="aba in documentos" v-show="aba.caminho === editor.ativa" :key="aba.caminho" :aba="aba" />
    <template v-if="!editor.abaAtiva">
      <Carregando v-if="sessao.esperando" :texto="sessao.trazendo ? 'Abrindo arquivos…' : 'Carregando repositórios…'" class="flex-1" />
      <EstadoVazio v-else icone="app:vscode" titulo="Nenhum arquivo aberto" texto="Escolha um no Explorador, ou dê dois cliques aqui para criar um." @dblclick.self="salvamento.criarRascunho()">
        <Botao data-foco-inicial @click="editor.abrir(ABA_DE_BOAS_VINDAS)">Abrir a página de boas-vindas</Botao>
      </EstadoVazio>
    </template>
    <SalvarArquivo v-if="salvamento.pedido" :key="salvamento.pedido.caminho" :pedido="salvamento.pedido" />
  </div>
</template>
