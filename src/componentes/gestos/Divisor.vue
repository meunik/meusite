<script setup lang="ts">
import { useRedimensionar } from '@/composables/useRedimensionar'

/** A divisa entre dois painéis: ponteiro, toque, setas (16 px), Home, End e duplo clique. */
const props = defineProps<{
  minimo: number
  maximo: number
  eixo: 'horizontal' | 'vertical'
  rotulo: string
  /** Padrão 1; -1 quando arrastar para a direita ou para baixo diminui o valor. */
  sentido?: 1 | -1
  /** Para onde o duplo clique volta. Sem isto, volta ao valor que tinha ao aparecer. */
  padrao?: number
}>()
const emit = defineEmits<{ terminar: [valor: number] }>()
const valor = defineModel<number>({ required: true })
const valorAoAparecer = valor.value

const { iniciar, ativo, aoTeclar, definir } = useRedimensionar({
  valor,
  minimo: () => props.minimo,
  maximo: () => props.maximo,
  eixo: () => props.eixo,
  sentido: () => props.sentido,
  aoTerminar: (final) => emit('terminar', final)
})
</script>

<template>
  <!-- O ::before só existe no toque: aumenta a área do dedo sem engrossar a divisa. -->
  <div
    role="separator"
    tabindex="0"
    :aria-label="rotulo"
    :aria-orientation="eixo === 'horizontal' ? 'vertical' : 'horizontal'"
    :aria-valuenow="valor"
    :aria-valuemin="minimo"
    :aria-valuemax="maximo"
    class="relative z-1 shrink-0 touch-none rounded-pilula transition-colors duration-(--duracao-rapida) select-none before:absolute hover:bg-destaque-alpha pointer-coarse:before:content-['']"
    :class="[
      eixo === 'horizontal' ? 'w-1.5 cursor-col-resize before:-inset-x-2 before:inset-y-0' : 'h-1.5 cursor-row-resize before:inset-x-0 before:-inset-y-2',
      ativo && 'bg-destaque-alpha'
    ]"
    @pointerdown="iniciar"
    @keydown="aoTeclar"
    @dblclick="definir(padrao ?? valorAoAparecer)"
  />
</template>
