<script setup lang="ts">
import Icone from './Icone.vue'

/** Uma opção de escolha única. Vai sempre dentro de `GrupoDeOpcoes`, que cuida das setas. Sob o mouse o fundo é neutro: a cor é só da escolhida. */
defineProps<{ titulo: string; descricao?: string; selecionado: boolean }>()
defineEmits<{ escolher: [] }>()
defineSlots<{ previa?(): unknown }>()
</script>

<template>
  <button
    type="button"
    role="radio"
    :aria-checked="selecionado"
    :tabindex="selecionado ? 0 : -1"
    class="relative flex min-w-0 flex-col gap-2 rounded-grande p-2 text-left transition-colors duration-(--duracao-rapida)"
    :class="selecionado ? 'bg-ativo' : 'bg-cartao hover:bg-campo'"
    @click="$emit('escolher')"
  >
    <span v-if="$slots.previa" class="relative block h-24 w-full overflow-hidden rounded-medio bg-campo">
      <slot name="previa" />
    </span>
    <span class="flex items-start gap-2 px-1 pb-1">
      <span class="min-w-0 flex-1">
        <span class="block font-semibold text-texto-titulo">{{ titulo }}</span>
        <span v-if="descricao" class="block text-mini text-texto-secundario">{{ descricao }}</span>
      </span>
      <span
        class="grid size-5 shrink-0 place-items-center rounded-pilula bg-primario text-primario-texto"
        :class="{ invisible: !selecionado }"
      >
        <Icone nome="lucide:check" :tamanho="14" />
      </span>
    </span>
  </button>
</template>
