<script setup lang="ts">
import { nextTick, onMounted, ref, useTemplateRef, watch } from 'vue'
import { usePele } from '@/composables/usePele'

/**
 * Cartões do mesmo tamanho: o maior dita a largura e a altura de todos, e cabem tantos por linha quantos a tela deixar.
 * A largura do maior é medida, porque o CSS só sabe igualar colunas esticando.
 */
defineSlots<{ default(): unknown }>()

const lista = useTemplateRef<HTMLElement>('lista')
const largura = ref<number | null>(null)

async function medir() {
  largura.value = null
  await nextTick()
  const cartoes = [...lista.value?.children ?? []] as HTMLElement[]
  largura.value = Math.max(...cartoes.map(({ offsetWidth }) => offsetWidth)) + 1
}
onMounted(medir)
// Cada pele tem a sua fonte.
watch(usePele(), medir, { flush: 'post' })
</script>

<template>
  <ul
    ref="lista"
    class="grid auto-rows-fr gap-3"
    :class="{ 'justify-items-start': largura === null }"
    :style="{ gridTemplateColumns: largura === null ? 'max-content' : `repeat(auto-fill, minmax(min(100%, ${largura}px), ${largura}px))` }"
  >
    <slot />
  </ul>
</template>
