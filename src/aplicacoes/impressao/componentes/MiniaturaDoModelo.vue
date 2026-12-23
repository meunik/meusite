<script setup lang="ts">
import { computed } from 'vue'

/** O desenho resumido de um modelo, com as cores do tema. */
const { id } = defineProps<{ id: string }>()

/** Barras do desenho: "x y largura altura", com "!" nas partes de destaque. */
const DESENHOS = new Map([
  ['classico', ['4 4 13 3!', '4 9 20 1', '4 13 20 1', '4 17 20 1', '4 21 20 1', '4 25 20 1', '4 29 14 1']],
  ['compacto', ['4 4 9 3!', '18 4 6 1', '18 6 6 1', '4 10 20 1', '4 12 20 1', '4 15 9 1', '15 15 9 1', '4 18 20 1', '4 20 20 1', '4 23 20 1', '4 25 20 1', '4 28 12 1', '4 30 9 1']],
  ['duas-colunas', ['0 0 10 36!', '13 4 11 1', '13 8 11 1', '13 11 11 1', '13 16 11 1', '13 19 11 1', '13 24 11 1', '13 27 7 1']],
  ['timeline', ['4 4 1 5!', '7 4 12 2', '7 7 8 1', '5 13 1 18', '4 13 3 3!', '9 14 15 1', '4 20 3 3!', '9 21 15 1', '4 27 3 3!', '9 28 11 1']],
  ['moderno', ['0 0 28 9!', '4 13 8 1', '4 16 20 1', '4 19 20 1', '4 24 9 1', '15 24 9 1', '4 27 9 1', '15 27 9 1']],
  ['minimalista', ['7 5 14 2!', '10 9 8 1', '4 13 20 .5', '4 18 20 1', '4 23 20 1', '4 28 13 1']]
])

const barras = computed(() => (DESENHOS.get(id) ?? []).map((barra) => {
  const [x, y, largura, altura] = barra.replace('!', '').split(' ')
  return { x, y, largura, altura, forte: barra.endsWith('!') }
}))
</script>

<template>
  <span class="absolute inset-0 grid place-items-center p-2" aria-hidden="true">
    <svg viewBox="0 0 28 36" class="h-20 rounded-pequeno bg-janela">
      <rect
        v-for="(barra, indice) in barras"
        :key="indice"
        :x="barra.x"
        :y="barra.y"
        :width="barra.largura"
        :height="barra.altura"
        :class="barra.forte ? 'fill-destaque' : 'fill-texto-secundario'"
      />
    </svg>
  </span>
</template>
