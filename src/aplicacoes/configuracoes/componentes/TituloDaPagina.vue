<script setup lang="ts">
import { computed } from 'vue'
import Botao from '@/componentes/base/Botao.vue'
import { usePele } from '@/composables/usePele'

/**
 * O nome da página. Com a janela larga, fica onde o sistema o põe: grande, em cima do conteúdo, ou na altura da barra da
 * janela, que passa por cima e recebe o arraste. Estreita, é sempre uma linha abaixo da barra, com o botão de voltar.
 * No celular essa linha é o próprio cabeçalho do aplicativo.
 */
defineProps<{ titulo: string }>()
defineEmits<{ voltar: [] }>()

const FORMAS = {
  grande: { caixa: '@min-[640px]:px-6 @min-[640px]:pb-1', titulo: '@min-[640px]:text-enorme' },
  'na-barra-esquerda': { caixa: '@min-[640px]:h-(--altura-titulo) @min-[640px]:px-6 @min-[640px]:pt-0', titulo: '@min-[640px]:text-medio' },
  'na-barra-centro': { caixa: '@min-[640px]:h-(--altura-titulo) @min-[640px]:justify-center @min-[640px]:px-28 @min-[640px]:pt-0', titulo: '@min-[640px]:text-corpo' }
}
const pele = usePele()
const forma = computed(() => [FORMAS[pele.value.ajustes.titulo].caixa, pele.value.celular && '@max-[640px]:so-leitores'])
</script>

<template>
  <header class="flex shrink-0 items-center gap-1 px-3 pt-(--altura-titulo)" :class="forma">
    <Botao class="@min-[640px]:hidden" variante="fantasma" icone="lucide:chevron-left" rotulo="Voltar para a lista" @click="$emit('voltar')" />
    <h2 data-titulo-da-pagina tabindex="-1" class="min-w-0 truncate text-grande" :class="FORMAS[pele.ajustes.titulo].titulo">{{ titulo }}</h2>
  </header>
</template>
