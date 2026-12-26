<script setup lang="ts">
import { computed } from 'vue'
import Botao from '@/componentes/base/Botao.vue'
import EstadoVazio from '@/componentes/base/EstadoVazio.vue'
import Galeria from '@/componentes/fotos/Galeria.vue'
import QuadroExterno from '@/componentes/conteudo/QuadroExterno.vue'
import { useGithubStore } from '@/stores/github'
import { useArquivosStore } from '../stores/arquivos'
import type { Aba } from '../tipos'
import { idDaAba, idDoDocumento } from './abas'
import BoasVindas from './BoasVindas.vue'
import CaminhoDoArquivo from './CaminhoDoArquivo.vue'
import EditorDeTexto from './EditorDeTexto.vue'
import { useConteudo } from './useConteudo'
import VisualizadorDeCodigo from './VisualizadorDeCodigo.vue'
import VisualizadorDeMarkdown from './VisualizadorDeMarkdown.vue'

/** O conteúdo de uma aba, com o visualizador do tipo dela. Ganha a altura toda. `aoLado`: está na área ao lado da principal. */
const { aba, aoLado } = defineProps<{ aba: Aba; aoLado?: boolean }>()

const arquivos = useArquivosStore()
const github = useGithubStore()
const item = computed(() => arquivos.achar(aba.caminho))
const repo = computed(() => github.itens.find(({ nome }) => nome === item.value?.repo))
const ehArquivo = !aba.endereco && aba.editor !== 'boas-vindas'
const { texto, estado, carregar } = useConteudo(ehArquivo ? aba.caminho : null)

const visualizador = computed(() => {
  if (item.value?.editavel) return EditorDeTexto
  return aba.editor === 'markdown' ? VisualizadorDeMarkdown : VisualizadorDeCodigo
})
</script>

<template>
  <section
    :id="idDoDocumento(aba.caminho, aoLado)"
    role="tabpanel"
    :aria-labelledby="idDaAba(aba.caminho)"
    :aria-busy="ehArquivo && estado === 'carregando'"
    class="flex min-h-0 flex-1 flex-col"
  >
    <BoasVindas v-if="aba.editor === 'boas-vindas'" />
    <Galeria v-else-if="aba.editor === 'galeria'" embutida />
    <template v-else>
      <!-- O quadro já traz o endereço na barra dele. -->
      <CaminhoDoArquivo v-if="!aba.endereco" :aba="aba" />
      <QuadroExterno v-if="aba.endereco" :titulo="aba.titulo" :endereco="aba.endereco">
        <template v-if="aba.imagem" #imagem>
          <img :src="aba.icone" alt="" class="size-5 shrink-0 rounded-pequeno object-contain" />
        </template>
      </QuadroExterno>
      <EstadoVazio v-else-if="estado === 'erro'" icone="lucide:file-warning" titulo="Não foi possível carregar este arquivo">
        <Botao icone="lucide:rotate-cw" @click="carregar">Tentar de novo</Botao>
        <Botao v-if="repo" icone="lucide:external-link" :href="repo.url">Ver no GitHub</Botao>
      </EstadoVazio>
      <component :is="visualizador" v-else-if="estado === 'pronto'" v-model:texto="texto" :aba="aba" />
    </template>
  </section>
</template>
