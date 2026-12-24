<script setup lang="ts">
import { useTemplateRef } from 'vue'
import type { ArgsApp } from '@/tipos/sistema'
import LateralDeAjustes from './componentes/LateralDeAjustes.vue'
import TituloDaPagina from './componentes/TituloDaPagina.vue'
import { usePaginaAtual } from './usePaginaAtual'

/** Lista de páginas ao lado e a escolhida no resto. A forma de cada peça vem de `ajustes`, na pele. */
const { args } = defineProps<{ args: ArgsApp }>()

const raiz = useTemplateRef<HTMLElement>('raiz')
const { pagina, naLista, irPara, voltar, aoMontarPagina } = usePaginaAtual(() => args, raiz)
</script>

<template>
  <div ref="raiz" class="relative flex min-h-0 flex-1">
    <LateralDeAjustes
      class="w-full shrink-0 @min-[640px]:flex @min-[640px]:w-62"
      :class="naLista ? 'flex' : 'hidden'"
      :atual="pagina.id"
      @escolher="irPara"
    />
    <div class="min-w-0 flex-1 flex-col @min-[640px]:flex" :class="naLista ? 'hidden' : 'flex'" :data-pagina="pagina.id">
      <TituloDaPagina :titulo="pagina.titulo" @voltar="voltar" />
      <div class="@container flex min-h-0 flex-1 flex-col">
        <component :is="pagina.componente" :key="pagina.id" :args="args" @vue:mounted="aoMontarPagina" />
      </div>
    </div>
  </div>
</template>
