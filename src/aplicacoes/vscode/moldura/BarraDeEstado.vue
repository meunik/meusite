<script setup lang="ts">
import { computed } from 'vue'
import Icone from '@/componentes/base/Icone.vue'
import LinkExterno from '@/componentes/base/LinkExterno.vue'
import { DADOS } from '@/dados'
import { useGithubStore } from '@/stores/github'
import { nomeDaLinguagem } from '../editor/linguagens'
import { useArquivosStore } from '../stores/arquivos'
import { useEditorStore } from '../stores/editor'
import PrazoDoArquivo from './PrazoDoArquivo.vue'

const editor = useEditorStore()
const arquivos = useArquivosStore()
const github = useGithubStore()

const repositorios = computed(() => {
  if (github.estado === 'erro') return 'indisponível'
  if (github.estado !== 'ok') return 'carregando…'
  return `${github.itens.length} ${github.itens.length === 1 ? 'repositório' : 'repositórios'}`
})
const linguagem = computed(() => (editor.abaAtiva ? nomeDaLinguagem(editor.abaAtiva) : ''))
const modo = computed(() => {
  if (!linguagem.value || editor.abaAtiva?.endereco) return ''
  return arquivos.achar(editor.abaAtiva!.caminho)?.editavel ? 'Editando' : 'Somente leitura'
})
</script>

<template>
  <footer class="flex h-6 shrink-0 items-center gap-4 border-t border-borda-secundaria bg-footer px-3 text-mini whitespace-nowrap text-texto-principal">
    <LinkExterno
      :endereco="DADOS.github.perfil"
      title="Ver o perfil no GitHub"
      class="mr-auto inline-flex min-w-0 items-center gap-1.5 text-inherit! no-underline! -outline-offset-2 hover:underline!"
    >
      <Icone nome="mdi:github" :tamanho="14" />
      <span class="truncate">GitHub: {{ repositorios }}</span>
    </LinkExterno>
    <PrazoDoArquivo />
    <span v-if="linguagem">{{ linguagem }}</span>
    <span v-if="modo">{{ modo }}</span>
  </footer>
</template>
