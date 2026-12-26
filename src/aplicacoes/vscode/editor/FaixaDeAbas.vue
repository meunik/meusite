<script setup lang="ts">
import { nextTick, onMounted, watch } from 'vue'
import ListaReordenavel from '@/componentes/gestos/ListaReordenavel.vue'
import { useArquivosStore } from '../stores/arquivos'
import { useEditorStore } from '../stores/editor'
import { useMenuStore } from '../stores/menu'
import { useSalvamentoStore } from '../stores/salvamento'
import { idDaAba } from './abas'
import AbaDoEditor from './AbaDoEditor.vue'

/** `fechou`: uma aba saiu daqui e o foco precisa de lugar. */
const emit = defineEmits<{ fechou: [] }>()
const editor = useEditorStore()
const arquivos = useArquivosStore()
const salvamento = useSalvamentoStore()
const menu = useMenuStore()

const botaoDa = (caminho: string | null) => (caminho === null ? null : document.getElementById(idDaAba(caminho)))

function fechar(caminho: string) {
  if (salvamento.fechar(caminho)) emit('fechou')
}

function rolar(evento: WheelEvent) {
  const faixa = evento.currentTarget as HTMLElement
  if (faixa.scrollWidth <= faixa.clientWidth || !evento.deltaY) return
  evento.preventDefault()
  faixa.scrollLeft += evento.deltaY
}

/** `scrollIntoView` rolaria também a janela em volta. */
async function mostrarAtiva() {
  await nextTick()
  const aba = botaoDa(editor.ativa)?.closest<HTMLElement>('[data-chave]')
  const faixa = aba?.parentElement
  if (!aba || !faixa) return
  const [daAba, daFaixa] = [aba.getBoundingClientRect(), faixa.getBoundingClientRect()]
  faixa.scrollLeft += Math.min(0, daAba.left - daFaixa.left) + Math.max(0, daAba.right - daFaixa.right)
}

function aoTeclar(evento: KeyboardEvent) {
  const caminhos = editor.abas.map((aba) => aba.caminho)
  const atual = caminhos.findIndex((caminho) => botaoDa(caminho) === evento.target)
  if (atual < 0 || evento.shiftKey || evento.ctrlKey || evento.altKey || evento.metaKey) return
  if (evento.key === 'Delete') {
    evento.preventDefault()
    return fechar(caminhos[atual])
  }
  const destinos = new Map([['ArrowLeft', atual - 1], ['ArrowRight', atual + 1], ['Home', 0], ['End', caminhos.length - 1]])
  const destino = destinos.get(evento.key)
  if (destino === undefined) return
  evento.preventDefault()
  const caminho = caminhos.at(destino % caminhos.length)!
  editor.ativar(caminho)
  botaoDa(caminho)?.focus({ preventScroll: true })
}

onMounted(mostrarAtiva)
watch(() => editor.ativa, mostrarAtiva)
</script>

<template>
  <!-- `self`: só a área livre ao lado das abas cria arquivo; dois cliques numa aba não. -->
  <ListaReordenavel
    v-if="editor.abas.length"
    :itens="editor.abas"
    :chave="(aba) => aba.caminho"
    :rotulo="(aba) => aba.titulo"
    orientacao="horizontal"
    nome="Arquivos abertos"
    role="tablist"
    class="rolagem h-9 shrink-0 overflow-y-hidden bg-secundario [scrollbar-width:none]"
    @reordenar="editor.reordenar"
    @dblclick.self="salvamento.criarRascunho()"
    @wheel="rolar"
    @keydown="aoTeclar"
  >
    <template #item="{ item, arrastando }">
      <AbaDoEditor
        :aba="item"
        :ativa="item.caminho === editor.ativa"
        :arrastando="arrastando"
        :pendente="arquivos.pendente(item.caminho)"
        @ativar="editor.ativar(item.caminho)"
        @fechar="fechar(item.caminho)"
        @contextmenu="menu.abrir(item.caminho, $event)"
      />
    </template>
  </ListaReordenavel>
</template>
