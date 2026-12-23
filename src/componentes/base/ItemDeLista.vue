<script setup lang="ts">
import Icone from './Icone.vue'

defineOptions({ inheritAttrs: false })
const { recuo = 0, densidade = 'normal' } = defineProps<{
  icone?: string
  titulo: string
  detalhe?: string
  ativo?: boolean
  /** Nível na árvore: cada um afasta 12 px. */
  recuo?: number
  densidade?: 'compacta' | 'normal'
}>()
defineEmits<{ click: [evento: MouseEvent] }>()
defineSlots<{
  antes?(): unknown
  /** Fica fora do botão da linha: pode ter botões próprios (fechar, renomear). */
  depois?(): unknown
  /** Troca o título. */
  default?(): unknown
}>()
</script>

<template>
  <div
    class="group flex items-center rounded-pequeno transition-colors duration-(--duracao-rapida) hover:bg-hover"
    :class="ativo ? 'bg-ativo text-texto-titulo' : 'text-texto-principal'"
  >
    <button
      type="button"
      v-bind="$attrs"
      :aria-current="ativo || undefined"
      class="flex min-w-0 flex-1 items-center gap-2 rounded-pequeno pr-2 text-left"
      :class="densidade === 'compacta' ? 'min-h-6 text-pequeno' : 'min-h-9'"
      :style="{ paddingInlineStart: `${8 + recuo * 12}px` }"
      @click="$emit('click', $event)"
    >
      <slot name="antes" />
      <Icone v-if="icone" :nome="icone" :tamanho="densidade === 'compacta' ? 16 : 20" />
      <span class="min-w-0 flex-1 truncate">
        <slot>{{ titulo }}</slot>
        <span v-if="detalhe" class="text-mini" :class="[densidade === 'compacta' ? 'ml-2' : 'block truncate', !ativo && 'text-texto-secundario group-hover:text-texto-principal']">{{ detalhe }}</span>
      </span>
    </button>
    <span v-if="$slots.depois" class="flex shrink-0 items-center gap-1 pr-1">
      <slot name="depois" />
    </span>
  </div>
</template>
