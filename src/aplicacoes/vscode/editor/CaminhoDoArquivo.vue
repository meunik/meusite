<script setup lang="ts">
import { computed } from 'vue'
import Botao from '@/componentes/base/Botao.vue'
import { acharApp } from '@/sistema/registro'
import { useJanelasStore } from '@/stores/janelas'
import type { Aba } from '../tipos'

/** Acima do conteúdo: o caminho do arquivo e onde mais ele pode ser visto. */
const { aba } = defineProps<{ aba: Aba }>()

const ACOES = new Map([
  ['Profissional/Curriculo.md', [
    { app: 'curriculo', texto: 'Abrir no app Currículo', icone: 'lucide:external-link' },
    { app: 'impressao', texto: 'Imprimir', icone: 'lucide:printer' }
  ]],
  ['Setup.json', [{ app: 'setup', texto: 'Abrir Meu Setup', icone: 'lucide:external-link' }]]
])

const janelas = useJanelasStore()
const acoes = computed(() => (ACOES.get(aba.caminho) ?? []).filter(({ app }) => acharApp(app)))
</script>

<template>
  <div class="flex min-h-9 shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-1 text-mini text-texto-secundario">
    <p class="min-w-0 font-codigo wrap-anywhere">{{ aba.caminho.split('/').join(' › ') }}</p>
    <div v-if="acoes.length" class="flex flex-wrap gap-2">
      <Botao v-for="{ app, texto, icone } in acoes" :key="app" tamanho="pequeno" :icone="icone" @click="janelas.abrir(app)">{{ texto }}</Botao>
    </div>
  </div>
</template>
