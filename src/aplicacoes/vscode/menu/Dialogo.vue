<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue'
import { useMenuStore } from '../stores/menu'

/** Uma pergunta por cima do VSCode, que fica parado atrás. Esc e clicar fora fecham, e o foco volta para onde estava. */
defineProps<{ titulo: string }>()
defineSlots<{ default(): unknown; botoes?(): unknown }>()

const menu = useMenuStore()
const caixa = useTemplateRef<HTMLElement>('caixa')
const antes = document.activeElement

const fechar = () => { menu.dialogo = null }
onMounted(() => (caixa.value?.querySelector<HTMLElement>('[data-foco]') ?? caixa.value)?.focus({ preventScroll: true }))
onBeforeUnmount(() => {
  if (antes instanceof HTMLElement && antes.isConnected) requestAnimationFrame(() => antes.focus({ preventScroll: true }))
})
</script>

<template>
  <div class="absolute inset-0 z-5 grid place-items-center overflow-auto bg-veu p-4" @pointerdown.self="fechar" @keydown.stop.esc="fechar">
    <!-- Fundo cheio: dentro da janela o desfoque não pega, e o texto de trás apareceria. -->
    <div ref="caixa" role="dialog" aria-modal="true" :aria-label="titulo" tabindex="-1" class="flex w-full max-w-md flex-col gap-4 rounded-grande bg-papel-2 p-5 shadow-flutuante">
      <h2 class="text-medio wrap-anywhere">{{ titulo }}</h2>
      <slot />
      <div v-if="$slots.botoes" class="flex flex-wrap justify-end gap-2"><slot name="botoes" /></div>
    </div>
  </div>
</template>
