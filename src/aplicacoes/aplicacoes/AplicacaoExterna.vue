<script setup lang="ts">
import QuadroExterno from '@/componentes/conteudo/QuadroExterno.vue'
import IconeDoAplicativo from '@/componentes/sistema/IconeDoAplicativo.vue'
import type { DefinicaoApp } from '@/tipos/aplicacoes'

/** Um site do Marcos como aplicativo: Fotos e as aplicações públicas. */
defineProps<{ app: DefinicaoApp; endereco: string }>()
</script>

<template>
  <QuadroExterno :titulo="app.titulo" :endereco="endereco">
    <template #imagem><IconeDoAplicativo :app="app" :tamanho="24" /></template>
  </QuadroExterno>
</template>
