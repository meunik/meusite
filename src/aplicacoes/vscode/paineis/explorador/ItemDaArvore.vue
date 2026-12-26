<script setup lang="ts">
import { computed } from 'vue'
import Etiqueta from '@/componentes/base/Etiqueta.vue'
import Icone from '@/componentes/base/Icone.vue'
import ItemDeLista from '@/componentes/base/ItemDeLista.vue'
import { iconeDaPasta, iconeDoArquivo } from '@/icones/arquivos'
import { useGithubStore } from '@/stores/github'
import { useArquivosStore } from '../../stores/arquivos'
import { useEditorStore } from '../../stores/editor'
import { useMenuStore } from '../../stores/menu'
import { PASTA_DO_GITHUB, type ItemDaArvore } from '../../tipos'
import GuiasDeRecuo from './GuiasDeRecuo.vue'

const { item, nivel } = defineProps<{ item: ItemDaArvore; nivel: number; noTab: boolean }>()

const arquivos = useArquivosStore()
const editor = useEditorStore()
const github = useGithubStore()
const menu = useMenuStore()

const ehPasta = computed(() => item.tipo === 'pasta')
const aberta = computed(() => ehPasta.value && arquivos.abertas.has(item.caminho))
const selecionado = computed(() => arquivos.selecionado === item.caminho)
const naAbaAtiva = computed(() => editor.ativa === item.caminho)
const comMenu = computed(() => menu.aberto?.caminho === item.caminho)
const carregando = computed(() => item.caminho === PASTA_DO_GITHUB && github.estado === 'carregando')
const fork = computed(() => Boolean(item.repo) && github.itens.some((repo) => repo.nome === item.repo && repo.fork))

function acionar() {
  if (!ehPasta.value) return arquivos.abrirArquivo(item.caminho)
  arquivos.selecionado = item.caminho
  arquivos.alternar(item.caminho)
}
</script>

<template>
  <div role="none" class="relative" :class="{ 'rounded-pequeno bg-campo': (naAbaAtiva || comMenu) && !selecionado }">
    <GuiasDeRecuo :nivel="nivel" />
    <ItemDeLista
      :titulo="item.nome"
      :icone="ehPasta ? iconeDaPasta(item.nome, aberta) : iconeDoArquivo(item.nome)"
      :recuo="nivel"
      :ativo="selecionado"
      densidade="compacta"
      role="treeitem"
      :title="item.caminho"
      :tabindex="noTab ? 0 : -1"
      :aria-level="nivel + 1"
      :aria-expanded="ehPasta ? aberta : undefined"
      :aria-selected="selecionado"
      :data-caminho="item.caminho"
      class="gap-1.5! -outline-offset-2!"
      @click="acionar"
      @contextmenu="menu.abrir(item.caminho, $event)"
    >
      <template #antes>
        <Icone
          v-if="ehPasta"
          nome="lucide:chevron-right"
          :tamanho="14"
          class="transition-transform duration-(--duracao-rapida)"
          :class="{ 'rotate-90': aberta }"
        />
        <span v-else class="w-3.5 shrink-0" />
      </template>
      <template v-if="carregando || fork" #depois>
        <Icone v-if="carregando" nome="lucide:loader-circle" :tamanho="14" rotulo="Carregando" class="animate-spin" />
        <Etiqueta v-if="fork" class="min-h-0! px-2! py-0!">Fork</Etiqueta>
      </template>
    </ItemDeLista>
  </div>
</template>
