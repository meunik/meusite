<script setup lang="ts">
import { nextTick, onActivated, useTemplateRef, watch } from 'vue'
import { useArquivosStore } from '../../stores/arquivos'
import { useEditorStore } from '../../stores/editor'
import ItemDaArvore from './ItemDaArvore.vue'
import { useLinhas, type TipoDeItem } from './linhas'
import NovoItem from './NovoItem.vue'
import SituacaoDoGithub from './SituacaoDoGithub.vue'
import { useTeclasDaArvore } from './useTeclasDaArvore'

/** O campo de nome novo que está aberto, se há um. */
const criando = defineModel<TipoDeItem | null>('criando', { required: true })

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

async function terminarDeCriar() {
  criando.value = null
  await nextTick()
  if (document.activeElement === document.body) focar()
}
</script>

<template>
  <div
    ref="raiz"
    role="tree"
    aria-label="Arquivos"
    class="min-h-full px-1 pb-6"
    @click.self="arquivos.selecionado = null"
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
      <NovoItem v-else-if="linha.tipo === 'novo'" :key="linha.novo" :novo="linha.novo" :nivel="linha.nivel" @fim="terminarDeCriar" />
      <SituacaoDoGithub v-else :nivel="linha.nivel" />
    </template>
  </div>
</template>
