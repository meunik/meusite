<script setup lang="ts">
import { computed } from 'vue'
import icones from 'virtual:icones'

const { nome, tamanho = 16, rotulo } = defineProps<{
  /** Nome inteiro e literal: 'lucide:x', 'devicon:vuejs', 'app:marca'. */
  nome: string
  tamanho?: number
  /** Com rótulo o ícone é lido em voz alta; sem ele, é enfeite. */
  rotulo?: string
}>()

const LOSANGO = {
  corpo: '<path fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" d="m12 5 7 7-7 7-7-7z"/>',
  largura: 24,
  altura: 24
}

const desenho = computed(() => (Object.hasOwn(icones, nome) ? icones[nome] : LOSANGO))
</script>

<template>
  <svg
    xmlns="http://www.w3.org/2000/svg"
    class="inline-block shrink-0"
    :width="tamanho"
    :height="tamanho"
    :viewBox="`0 0 ${desenho.largura} ${desenho.altura}`"
    :role="rotulo ? 'img' : undefined"
    :aria-label="rotulo"
    :aria-hidden="rotulo ? undefined : true"
    v-html="desenho.corpo"
  />
</template>
