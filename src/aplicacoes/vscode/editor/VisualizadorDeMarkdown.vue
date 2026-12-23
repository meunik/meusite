<script setup lang="ts">
import { computed } from 'vue'
import Markdown from '@/componentes/conteudo/Markdown.vue'
import { useGithubStore } from '@/stores/github'
import { useArquivosStore } from '../stores/arquivos'
import type { Aba } from '../tipos'
import FrasesParaOChat from './FrasesParaOChat.vue'

const { aba } = defineProps<{ aba: Aba; texto: string }>()

const arquivos = useArquivosStore()
const github = useGithubStore()

/** De onde partem os links relativos do README de um repositório. */
const base = computed(() => {
  const nome = arquivos.achar(aba.caminho)?.repo
  const repo = nome && github.itens.find((candidato) => candidato.nome === nome)
  return repo ? `${repo.url}/blob/HEAD` : undefined
})
</script>

<template>
  <div class="rolagem min-h-0 flex-1 text-corpo -outline-offset-2" tabindex="0" role="region" :aria-label="aba.titulo">
    <div class="flex max-w-[80ch] flex-col gap-6 px-6 pt-2 pb-8">
      <Markdown :texto="texto" :base="base" />
      <FrasesParaOChat v-if="aba.caminho === 'README.md'" />
    </div>
  </div>
</template>
