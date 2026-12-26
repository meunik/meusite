<script setup lang="ts">
import { nextTick, onActivated, shallowRef, useTemplateRef, watch } from 'vue'
import { useArquivosStore } from '../../stores/arquivos'
import { useEditorStore } from '../../stores/editor'
import ItemDaArvore from './ItemDaArvore.vue'
import { useLinhas } from './linhas'
import MenuDaAreaVazia from './MenuDaAreaVazia.vue'
import NovaPasta from './NovaPasta.vue'
import SituacaoDoGithub from './SituacaoDoGithub.vue'
import { useTeclasDaArvore } from './useTeclasDaArvore'

/** O campo do nome da pasta nova está aberto. */
const criando = defineModel<boolean>('criando', { required: true })

const arquivos = useArquivosStore()
const editor = useEditorStore()
const raiz = useTemplateRef<HTMLElement>('raiz')
const linhas = useLinhas(criando)
const { noTab, lembrar, aoTeclar, focar, mostrar } = useTeclasDaArvore(linhas, raiz)

// Um repositório restaurado só entra na árvore quando a lista chega: por isso se observa também se ele já existe.
watch(
  [() => editor.ativa, () => Boolean(editor.ativa && arquivos.achar(editor.ativa))],
  ([ativa]) => { if (ativa) arquivos.revelar(ativa) },
  { immediate: true }
)
watch(() => arquivos.selecionado, (caminho) => {
  if (caminho) lembrar(caminho)
  void mostrar(caminho)
})
onActivated(() => mostrar(arquivos.selecionado))

/** Onde o botão direito abriu o menu da área livre. */
const menuEm = shallowRef<{ x: number; y: number } | null>(null)

/** Item da árvore e campo de texto têm o menu deles. */
function abrirMenu(evento: MouseEvent) {
  if (evento.defaultPrevented || (evento.target as Element).closest('[data-caminho], input, button')) return
  evento.preventDefault()
  // O que se cria daqui entra na raiz, como no VSCode, e não na pasta que estava escolhida.
  arquivos.selecionado = null
  menuEm.value = { x: evento.clientX, y: evento.clientY }
}

/** Quem tinha o foco saiu da tela: ele volta para a árvore. */
async function devolverFoco() {
  await nextTick()
  if (document.activeElement === document.body) focar()
}

function fecharMenu() {
  menuEm.value = null
  void devolverFoco()
}

function terminarDeCriar() {
  criando.value = false
  void devolverFoco()
}
</script>

<template>
  <div
    ref="raiz"
    role="tree"
    aria-label="Arquivos"
    class="min-h-full px-1 pb-6"
    @click.self="arquivos.selecionado = null"
    @contextmenu="abrirMenu"
    @keydown="aoTeclar"
  >
    <template v-for="linha in linhas" :key="linha.chave">
      <ItemDaArvore
        v-if="linha.tipo === 'item'"
        :item="linha.item"
        :nivel="linha.nivel"
        :no-tab="noTab === linha.item.caminho"
        @focusin="lembrar(linha.item.caminho)"
      />
      <NovaPasta v-else-if="linha.tipo === 'novo'" :nivel="linha.nivel" @fim="terminarDeCriar" />
      <SituacaoDoGithub v-else :nivel="linha.nivel" />
    </template>
    <MenuDaAreaVazia v-if="menuEm && raiz" :ancora="raiz" :ponto="menuEm" @nova-pasta="criando = true" @fechar="fecharMenu" />
  </div>
</template>
