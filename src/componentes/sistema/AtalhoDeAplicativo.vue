<script setup lang="ts">
import IconeDoAplicativo from './IconeDoAplicativo.vue'
import type { DefinicaoApp } from '@/tipos/aplicacoes'

/** Ícone grande com o nome embaixo: na área de trabalho, nas grades do menu e no celular (`semNome`: na dock). */
const { app, lugar = 'area', endereco } = defineProps<{
  app: Pick<DefinicaoApp, 'titulo' | 'icone' | 'imagem'>
  lugar?: 'area' | 'menu' | 'tela-cheia' | 'celular'
  semNome?: boolean
  /** Site fora daqui: vira link, em outra aba. */
  endereco?: string
}>()

const PECAS = {
  // na área de trabalho basta o movimento do ícone: nada acende em volta
  area: { classe: 'size-11 rounded-grande bg-secundario vidro md:[@media(height<890px)]:size-10', icone: 25, botao: '' },
  menu: { classe: 'size-11 rounded-grande bg-campo', icone: 25, botao: 'hover:bg-hover' },
  'tela-cheia': { classe: 'size-16 rounded-grande bg-campo', icone: 34, botao: 'hover:bg-hover' },
  celular: { classe: 'size-15 rounded-(--raio-icone) bg-(--fundo-icone) group-active:scale-90', icone: 31, botao: 'px-0! max-[359px]:[&>span:last-child]:text-[10px]' }
}
</script>

<template>
  <component
    :is="endereco ? 'a' : 'button'"
    v-bind="endereco ? { href: endereco, target: '_blank', rel: 'noopener noreferrer' } : { type: 'button' }"
    class="group flex text-inherit no-underline w-full flex-col items-center gap-1 rounded-medio px-1 py-1.5 transition-colors duration-(--duracao-rapida)"
    :class="PECAS[lugar].botao"
  >
    <span
      class="grid place-items-center text-icone-normal shadow-leve transition-[translate,scale] duration-(--duracao-media) ease-suave group-hover:-translate-y-0.5 group-hover:text-icone-ativo group-active:translate-y-0"
      :class="PECAS[lugar].classe"
    >
      <IconeDoAplicativo :app="app" :tamanho="PECAS[lugar].icone" />
    </span>
    <span class="line-clamp-2 w-full text-center text-mini/tight wrap-break-word" :class="{ 'so-leitores': semNome }"><slot>{{ app.titulo }}</slot></span>
  </component>
</template>
