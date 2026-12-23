<script setup lang="ts">
import { useTemplateRef, watch } from 'vue'
import type { Comando } from '@/tipos/cerebro'

/** Os comandos que casam com o que foi digitado. O foco nunca sai do campo: `pointerdown.prevent`. */
const { id, escolhido } = defineProps<{ id: string; comandos: Comando[]; escolhido: number }>()
const emit = defineEmits<{ escolher: [comando: string] }>()

const itens = useTemplateRef<HTMLElement[]>('itens')
watch(() => escolhido, (indice) => itens.value?.[indice]?.scrollIntoView({ block: 'nearest' }), { flush: 'post' })
</script>

<template>
  <ul
    :id="id"
    class="rolagem absolute inset-x-3 bottom-[calc(100%+6px)] z-10 max-h-[min(264px,50cqh)] rounded-medio border border-borda-destaque bg-menu vidro p-1 shadow-flutuante @min-[520px]:inset-x-4"
    role="listbox"
    aria-label="Comandos"
  >
    <li
      v-for="({ comando, descricao }, indice) in comandos"
      :id="`${id}-${indice}`"
      ref="itens"
      :key="comando"
      class="group grid cursor-pointer rounded-pequeno px-2.5 py-1 hover:bg-linha-ativa aria-selected:bg-ativo aria-selected:shadow-[inset_2px_0_var(--destaque)] @min-[520px]:grid-cols-[14ch_minmax(0,1fr)] @min-[520px]:gap-[2ch]"
      role="option"
      :aria-selected="indice === escolhido"
      @pointerdown.prevent
      @mousedown.prevent
      @click="emit('escolher', comando)"
    >
      <span class="text-texto-titulo">{{ comando }}</span>
      <span class="text-terminal-suave group-aria-selected:text-terminal-texto">{{ descricao }}</span>
    </li>
  </ul>
</template>
