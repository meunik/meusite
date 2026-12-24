<script setup lang="ts">
import IconeDoAplicativo from './IconeDoAplicativo.vue'
import type { DefinicaoApp } from '@/tipos/aplicacoes'

/** Ícone grande com o nome embaixo: na área de trabalho e nas grades do menu. */
const { app, lugar = 'area' } = defineProps<{ app: DefinicaoApp; lugar?: 'area' | 'menu' | 'tela-cheia' }>()

const PECAS = {
  // na área de trabalho basta o movimento do ícone: nada acende em volta
  area: { classe: 'size-11 bg-secundario vidro md:[@media(height<890px)]:size-10', icone: 25, botao: '' },
  menu: { classe: 'size-11 bg-campo', icone: 25, botao: 'hover:bg-hover' },
  'tela-cheia': { classe: 'size-16 bg-campo', icone: 34, botao: 'hover:bg-hover' }
}
</script>

<template>
  <button
    type="button"
    class="group flex w-full flex-col items-center gap-1 rounded-medio px-1 py-1.5 transition-colors duration-(--duracao-rapida)"
    :class="PECAS[lugar].botao"
  >
    <span
      class="grid place-items-center rounded-grande text-icone-normal shadow-leve transition-transform duration-(--duracao-media) ease-suave group-hover:-translate-y-0.5 group-hover:text-icone-ativo group-active:translate-y-0"
      :class="PECAS[lugar].classe"
    >
      <IconeDoAplicativo :app="app" :tamanho="PECAS[lugar].icone" />
    </span>
    <span class="line-clamp-2 w-full text-center text-mini/tight wrap-break-word"><slot>{{ app.titulo }}</slot></span>
  </button>
</template>
