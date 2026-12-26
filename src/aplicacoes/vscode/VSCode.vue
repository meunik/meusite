<script setup lang="ts">
import { computed, nextTick, useTemplateRef, watch } from 'vue'
import { useJanelaAtual } from '@/composables/useJanelaAtual'
import type { ArgsApp } from '@/tipos/sistema'
import AreaDoEditor from './editor/AreaDoEditor.vue'
import FaixaDeAbas from './editor/FaixaDeAbas.vue'
import { useEndereco } from './editor/endereco'
import { useSessaoStore } from './editor/sessao'
import Compartilhar from './menu/Compartilhar.vue'
import Excluir from './menu/Excluir.vue'
import MenuDoArquivo from './menu/MenuDoArquivo.vue'
import Renomear from './menu/Renomear.vue'
import BarraDeAtividades from './moldura/BarraDeAtividades.vue'
import BarraDeEstado from './moldura/BarraDeEstado.vue'
import PainelLateral from './moldura/PainelLateral.vue'
import { usePainel } from './moldura/usePainel'
import { useArquivosStore } from './stores/arquivos'
import { useEditorStore } from './stores/editor'
import { useMenuStore } from './stores/menu'
import { useSalvarEVencer } from './editor/useSalvarEVencer'

const { args } = defineProps<{ args: ArgsApp }>()

const editor = useEditorStore()
const sessao = useSessaoStore()
const menu = useMenuStore()
const janela = useJanelaAtual()
const raiz = useTemplateRef<HTMLElement>('raiz')
const { gaveta, largura, maximo, recolher } = usePainel(raiz, focarNoEditor)

const DIALOGOS = { compartilhar: Compartilhar, renomear: Renomear, excluir: Excluir }
/** O item pode sair do ar com a pergunta na tela: ela sai junto. */
const perguntando = computed(() => (menu.dialogo ? useArquivosStore().achar(menu.dialogo.caminho) : null))

// Antes do primeiro desenho: o foco inicial da janela precisa da aba já na tela.
sessao.iniciar(Boolean(args.arquivo || args.arquivos))
watch(() => args, ({ arquivo, arquivos }) => {
  sessao.abrirCaminho(arquivo)
  void sessao.abrirSalvos(arquivos)
}, { immediate: true })
useEndereco()
useSalvarEVencer(janela.ativa)
watch(() => editor.abaAtiva?.titulo, (titulo) => janela.definirTitulo(titulo ? `${titulo} · VSCode` : 'VSCode'), { immediate: true })

/** A aba ativa ou, sem nenhuma, o botão da área vazia. */
async function focarNoEditor() {
  await nextTick()
  raiz.value?.querySelector<HTMLElement>('[data-foco-inicial]')?.focus({ preventScroll: true })
}

function sairDaGavetaPeloVeu() {
  recolher()
  void focarNoEditor()
}

/** Esc fecha a gaveta, menos quando é de um campo (cancelar o nome novo, limpar a pesquisa). */
function sairDaGavetaPeloTeclado({ target }: KeyboardEvent) {
  if (!gaveta.value || editor.painel === null || target instanceof HTMLInputElement) return
  const botao = raiz.value?.querySelector<HTMLElement>(`[data-atividade="${editor.painel}"]`)
  recolher()
  botao?.focus()
}
</script>

<template>
  <div ref="raiz" class="relative flex min-h-0 flex-1 flex-col bg-principal text-pequeno" @keydown.esc="sairDaGavetaPeloTeclado">
    <div class="relative flex min-h-0 flex-1" :inert="perguntando !== null">
      <BarraDeAtividades />
      <PainelLateral v-model:largura="largura" :gaveta="gaveta" :maximo="maximo" @recolher="sairDaGavetaPeloVeu" />
      <div class="flex min-w-0 flex-1 flex-col" :inert="gaveta && editor.painel !== null">
        <FaixaDeAbas @fechou="focarNoEditor" />
        <AreaDoEditor />
      </div>
    </div>
    <BarraDeEstado />
    <component :is="DIALOGOS[menu.dialogo.tipo]" v-if="menu.dialogo && perguntando" :key="menu.dialogo.caminho" :item="perguntando" />
    <MenuDoArquivo v-if="menu.aberto" :pedido="menu.aberto" />
  </div>
</template>
