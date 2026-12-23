<script setup lang="ts">
import ListaDeMarkdown from './ListaDeMarkdown.vue'
import NosEmLinha from './NosEmLinha.vue'
import TabelaDeMarkdown from './TabelaDeMarkdown.vue'
import type { NoDeBloco } from '@/utilitarios/markdown/tipos'

/** Interno: desenha a árvore de blocos. O espaço entre eles é o `gap` de quem está em volta. */
defineProps<{ blocos: NoDeBloco[] }>()
defineSlots<{ codigo(props: { codigo: string; linguagem: string }): unknown }>()

/** A janela já tem um h2: o conteúdo começa em h3. */
const TITULOS = [
  { marca: 'h3', classe: 'text-enorme' },
  { marca: 'h4', classe: 'mt-4 text-grande' },
  { marca: 'h5', classe: 'mt-3 text-medio' },
  { marca: 'h6', classe: 'mt-2 text-corpo' }
]
const titulo = (nivel: number) => TITULOS[Math.min(nivel, TITULOS.length) - 1]
</script>

<template>
  <template v-for="(bloco, indice) in blocos" :key="indice">
    <component
      :is="titulo(bloco.nivel).marca"
      v-if="bloco.tipo === 'titulo'"
      class="first:mt-0"
      :class="titulo(bloco.nivel).classe"
    >
      <NosEmLinha :nos="bloco.filhos" />
    </component>
    <p v-else-if="bloco.tipo === 'paragrafo'"><NosEmLinha :nos="bloco.filhos" /></p>
    <blockquote v-else-if="bloco.tipo === 'citacao'" class="flex flex-col gap-2 rounded-medio bg-cartao px-4 py-3">
      <BlocosDeMarkdown :blocos="bloco.filhos">
        <template #codigo="dentro"><slot name="codigo" v-bind="dentro" /></template>
      </BlocosDeMarkdown>
    </blockquote>
    <slot v-else-if="bloco.tipo === 'codigo'" name="codigo" :codigo="bloco.texto" :linguagem="bloco.linguagem" />
    <ListaDeMarkdown v-else-if="bloco.tipo === 'lista'" :lista="bloco">
      <template #codigo="dentro"><slot name="codigo" v-bind="dentro" /></template>
    </ListaDeMarkdown>
    <TabelaDeMarkdown v-else-if="bloco.tipo === 'tabela'" :tabela="bloco" />
    <div v-else role="separator" class="h-4" />
  </template>
</template>
