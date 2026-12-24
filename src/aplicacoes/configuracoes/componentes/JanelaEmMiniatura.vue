<script setup lang="ts">
import { computed } from 'vue'
import type { DefinicaoDePele } from '@/tipos/sistema'

/** Uma janela da `MiniaturaDaTela`: moldura, controles e três linhas de texto. */
const { pele } = defineProps<{ pele: DefinicaoDePele }>()

const CORES = { fechar: 'bg-controle-fechar', minimizar: 'bg-controle-minimizar', maximizar: 'bg-controle-maximizar' }

const formatoDoControle = computed(() => (pele.janela.formato === 'retangular' ? 'h-0.5 w-1.5' : 'size-1.5 rounded-pilula'))
const cantos = computed(() => (pele.janela.formato === 'retangular' ? 'rounded-pequeno' : 'rounded-medio'))
</script>

<template>
  <span class="flex flex-col overflow-hidden bg-janela vidro shadow-leve" :class="cantos">
    <span
      class="flex h-3 shrink-0 items-center gap-1 bg-janela-barra px-1.5"
      :class="{ 'justify-end': pele.janela.ladoDosControles === 'direita' }"
    >
      <span
        v-for="controle in pele.janela.ordem"
        :key="controle"
        :class="[formatoDoControle, pele.janela.formato === 'circulo-colorido' ? CORES[controle] : 'bg-icone-normal']"
      />
    </span>
    <!-- A moldura vai pela metade: a janela aqui é bem menor. -->
    <span class="mx-[calc(var(--moldura)/2)] mb-[calc(var(--moldura)/2)] flex min-h-0 flex-1 flex-col gap-1 rounded-b-[inherit] bg-(--miolo) px-2 pt-1">
      <span class="h-1 w-1/3 rounded-pilula bg-destaque" />
      <span class="h-1 w-2/3 rounded-pilula bg-texto-secundario" />
      <span class="h-1 w-1/2 rounded-pilula bg-texto-secundario" />
    </span>
  </span>
</template>
